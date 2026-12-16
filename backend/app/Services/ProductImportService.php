<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

class ProductImportService
{
    private const AVAILABILITY_STATUSES = [
        'listed', 'on_request', 'discontinued', 'not_sold', 'needs_review',
    ];

    private const IMPORT_FIELDS = [
        'category_id', 'product_code', 'name', 'brand', 'price', 'stock',
        'specifications', 'listing_status', 'availability_status', 'source_product_type',
        'specifications_uncertain', 'specifications_missing', 'source_metadata',
    ];

    public function __construct(private readonly ProductMasterDatasetRegistry $registry) {}

    /**
     * Validate the complete JSONL input before any persistence is attempted.
     * Dry runs inspect current records and schema but never write to the database.
     */
    public function import(string $path, bool $dryRun = false, bool $allowProvisionalCategoryMappings = false): array
    {
        $records = $this->parseAndValidate($path);
        $mapping = $this->registry->availabilityFor($path, array_column($records, 'product_code'));
        $records = $this->applyAvailabilityMapping($records, $mapping);
        $schema = $this->schemaReadiness();
        $categoryIds = $this->categoryIds();
        $missingCategories = array_values(array_diff(
            array_unique(array_column($records, 'category_slug')),
            array_keys($categoryIds),
        ));
        $provisionalMappings = array_values(array_map(
            fn (array $record): string => $record['product_code'].' ('.$record['source_product_type'].' -> '.$record['category_slug'].')',
            array_filter($records, fn (array $record): bool => $record['category_mapping_provisional']),
        ));

        if (! $dryRun) {
            if ($provisionalMappings !== [] && ! $allowProvisionalCategoryMappings) {
                throw new RuntimeException('Pemetaan kategori provisional memerlukan persetujuan eksplisit: '.implode(', ', $provisionalMappings).'.');
            }
            if ($schema !== []) {
                throw new RuntimeException('Skema belum siap: kolom '.implode(', ', $schema).' belum tersedia. Jalankan migration setelah mendapat persetujuan.');
            }

            if ($missingCategories !== []) {
                throw new RuntimeException('Kategori target belum tersedia: '.implode(', ', $missingCategories).'. Import dibatalkan tanpa perubahan.');
            }

            return $this->persist($records, $categoryIds);
        }

        return $this->preview($records, $categoryIds, $missingCategories, $schema, $mapping);
    }

    private function parseAndValidate(string $path): array
    {
        if (! is_file($path) || ! is_readable($path)) {
            throw new RuntimeException('File JSONL tidak ditemukan atau tidak dapat dibaca.');
        }

        $contents = file_get_contents($path);
        if ($contents === false || preg_match('//u', $contents) !== 1) {
            throw new RuntimeException('File harus berupa teks UTF-8 yang valid.');
        }

        $records = [];
        $errors = [];
        $seenCodes = [];
        foreach (preg_split('/\R/u', $contents) as $index => $line) {
            $lineNumber = $index + 1;
            if (trim($line) === '') {
                continue;
            }

            try {
                $source = json_decode($line, true, 512, JSON_THROW_ON_ERROR);
            } catch (\JsonException $exception) {
                $errors[] = "baris {$lineNumber}: JSON tidak valid ({$exception->getMessage()})";

                continue;
            }

            if (! is_array($source) || array_is_list($source)) {
                $errors[] = "baris {$lineNumber}: setiap JSONL harus berupa object.";

                continue;
            }

            $recordErrors = [];
            $code = $this->requiredString($source, 'product_id', 100, $recordErrors);
            $name = $this->requiredString($source, 'nama_produk', 180, $recordErrors);
            $type = $this->requiredString($source, 'tipe', 120, $recordErrors);
            $normalizedType = $type === null ? '' : mb_strtolower(trim($type));
            $categoryMap = config('product_master.category_map', []);
            $categorySlug = is_array($categoryMap)
                ? ($categoryMap[$normalizedType] ?? null)
                : null;
            if ($type !== null && $categorySlug === null) {
                $recordErrors[] = 'tipe tidak memiliki pemetaan kategori yang disetujui';
            }

            $price = $this->nonNegativeInteger($source['harga_rp'] ?? null, 'harga_rp', false, $recordErrors);
            $stock = $this->nonNegativeInteger($source['stok'] ?? null, 'stok', true, $recordErrors);
            $brand = $this->optionalString($source['merek'] ?? null, 'merek', 120, $recordErrors);
            $listingStatus = $this->requiredString($source, 'status_etalase_23nov2026', 120, $recordErrors);
            $specifications = $this->jsonObject($source['spesifikasi'] ?? null, 'spesifikasi', $recordErrors);
            $uncertain = $this->jsonObject($source['spesifikasi_dugaan'] ?? null, 'spesifikasi_dugaan', $recordErrors);
            $missing = $this->stringList($source['spesifikasi_kosong'] ?? null, 'spesifikasi_kosong', $recordErrors);
            $specificationSources = $this->stringList($source['sumber_spesifikasi'] ?? null, 'sumber_spesifikasi', $recordErrors);
            $model = $this->optionalString($source['model'] ?? null, 'model', 180, $recordErrors);
            $sourceCategory = $this->optionalString($source['kategori'] ?? null, 'kategori', 120, $recordErrors);
            $verification = $this->optionalString($source['tingkat_verifikasi'] ?? null, 'tingkat_verifikasi', 2000, $recordErrors);
            $sourceNote = $this->optionalString($source['catatan'] ?? null, 'catatan', 10000, $recordErrors);
            $sourceData = $this->optionalString($source['sumber_data'] ?? null, 'sumber_data', 2000, $recordErrors);
            $tax = $this->optionalString($source['pajak'] ?? null, 'pajak', 100, $recordErrors);
            $fileStatus = $this->optionalString($source['status_katalog_file'] ?? null, 'status_katalog_file', 120, $recordErrors);
            $needsCheck = $source['perlu_cek_status'] ?? null;
            if ($needsCheck !== null && ! is_bool($needsCheck)) {
                $recordErrors[] = 'perlu_cek_status harus boolean atau null';
            }

            // The current v8 JSONL does not carry a normalized availability field.
            // Keep that decision explicit instead of inferring it from stock/listing.
            $hasSourceAvailability = array_key_exists('availability_status', $source) && $source['availability_status'] !== null;
            $availability = $hasSourceAvailability ? $source['availability_status'] : 'needs_review';
            if (! is_string($availability) || ! in_array($availability, self::AVAILABILITY_STATUSES, true)) {
                $recordErrors[] = 'availability_status harus salah satu status yang didukung';
            }

            if ($code !== null && isset($seenCodes[$code])) {
                $recordErrors[] = "product_id duplikat; pertama kali pada baris {$seenCodes[$code]}";
            }
            if ($code !== null) {
                $seenCodes[$code] = $lineNumber;
            }

            if ($recordErrors !== []) {
                $errors[] = "baris {$lineNumber} (".($code ?? 'tanpa ID').'): '.implode('; ', $recordErrors);

                continue;
            }

            $records[] = [
                'line' => $lineNumber,
                'product_code' => $code,
                'name' => $name,
                'brand' => $brand,
                'price' => $price,
                'stock' => $stock,
                'category_slug' => $categorySlug,
                'category_mapping_provisional' => in_array($normalizedType, config('product_master.provisional_category_types', []), true),
                'source_product_type' => $type,
                'listing_status' => $listingStatus,
                'availability_status' => $availability,
                'availability_from_source' => $hasSourceAvailability,
                'specifications' => $specifications,
                'specifications_uncertain' => $uncertain,
                'specifications_missing' => $missing,
                'source_metadata' => [
                    'source_dataset' => null,
                    'model' => $model,
                    'source_category' => $sourceCategory,
                    'status_katalog_file' => $fileStatus,
                    'tax_label' => $tax,
                    'needs_status_check' => $needsCheck,
                    'verification_level' => $verification,
                    'specification_sources' => $specificationSources,
                    'source_notes' => $sourceNote,
                    'source_data' => $sourceData,
                ],
            ];
        }

        if ($errors !== []) {
            throw new RuntimeException("Dataset tidak valid:\n- ".implode("\n- ", $errors));
        }

        if ($records === []) {
            throw new RuntimeException('Dataset tidak memiliki record produk.');
        }

        return $records;
    }

    private function applyAvailabilityMapping(array $records, array $mapping): array
    {
        foreach ($records as &$record) {
            $code = $record['product_code'];
            $mapped = $mapping['availability'][$code] ?? null;

            if ($record['availability_from_source']) {
                if ($mapped !== null && $record['availability_status'] !== $mapped) {
                    throw new RuntimeException("Klasifikasi availability source konflik dengan mapping terverifikasi untuk {$code}.");
                }
                $classificationSource = 'jsonl';
            } else {
                $record['availability_status'] = $mapped ?? 'needs_review';
                $classificationSource = $mapped === null ? 'review_required' : 'config:'.$mapping['dataset'];
            }

            $record['source_metadata']['source_dataset'] = $mapping['dataset'];
            $record['source_metadata']['availability_classification_source'] = $classificationSource;
            $record['source_metadata']['dataset_sha256'] = $mapping['fingerprint'];
            $record['source_metadata']['availability_provenance'] = $mapping['provenance'];
        }
        unset($record);

        return $records;
    }

    private function preview(array $records, array $categoryIds, array $missingCategories, array $missingColumns, array $mapping): array
    {
        $codes = array_column($records, 'product_code');
        $existing = $this->existingByCode($codes);
        $created = 0;
        $updated = 0;
        $unchanged = 0;

        foreach ($records as $record) {
            if (! isset($existing[$record['product_code']])) {
                $created++;

                continue;
            }

            if ($this->wouldChange($existing[$record['product_code']], $record, $categoryIds)) {
                $updated++;
            } else {
                $unchanged++;
            }
        }

        $dummyCount = Schema::hasTable('products')
            ? Product::query()->where(function ($query): void {
                $query->where('name', 'like', '%[DUMMY]%')
                    ->orWhere('sku', 'like', '%DEMO%');
            })->count()
            : 0;

        $availabilityBreakdown = array_fill_keys(self::AVAILABILITY_STATUSES, 0);
        foreach (array_count_values(array_column($records, 'availability_status')) as $status => $count) {
            $availabilityBreakdown[$status] = $count;
        }
        $publicStatuses = config('product_master.public_availability_statuses', ['listed', 'on_request']);
        $eligibleCodes = array_values(array_map(
            fn (array $record): string => $record['product_code'],
            array_filter($records, fn (array $record): bool => in_array($record['availability_status'], $publicStatuses, true)),
        ));
        $nonPublic = count($records) - count($eligibleCodes);
        $existingEligibleInactive = 0;
        $existingNonPublicActive = 0;
        foreach ($records as $record) {
            $product = $existing[$record['product_code']] ?? null;
            if ($product === null) {
                continue;
            }
            if (in_array($record['availability_status'], $publicStatuses, true) && ! $product->is_active) {
                $existingEligibleInactive++;
            } elseif (! in_array($record['availability_status'], $publicStatuses, true) && $product->is_active) {
                $existingNonPublicActive++;
            }
        }

        return [
            'input_records' => count($records),
            'valid_records' => count($records),
            'invalid_records' => 0,
            'created' => $created,
            'updated' => $updated,
            'unchanged' => $unchanged,
            'skipped' => 0,
            'requiring_review' => count(array_filter($records, fn (array $record): bool => $record['availability_status'] === 'needs_review')),
            'uncertain_specifications' => count(array_filter($records, fn (array $record): bool => $record['specifications_uncertain'] !== [])),
            'category_mappings' => array_values(array_unique(array_map(
                fn (array $record): string => $record['source_product_type'].' -> '.$record['category_slug'],
                $records,
            ))),
            'provisional_category_mappings' => array_values(array_map(
                fn (array $record): string => $record['product_code'].' ('.$record['source_product_type'].' -> '.$record['category_slug'].')',
                array_filter($records, fn (array $record): bool => $record['category_mapping_provisional']),
            )),
            'dataset_version' => $mapping['dataset'],
            'dataset_sha256' => $mapping['fingerprint'],
            'availability_mapping_provenance' => $mapping['provenance'],
            'availability_breakdown' => $availabilityBreakdown,
            'listing_status_breakdown' => array_count_values(array_column($records, 'listing_status')),
            'proposed_public_eligible' => count($eligibleCodes),
            'proposed_non_public' => $nonPublic,
            'proposed_publication_changes' => [
                'eligible_product_codes' => $eligibleCodes,
                'would_activate_existing' => $existingEligibleInactive,
                'active_non_public_conflicts' => $existingNonPublicActive,
            ],
            'missing_categories_in_database' => $missingCategories,
            'missing_database_columns' => $missingColumns,
            'existing_dummy_fixtures' => $dummyCount,
            'new_records_default_is_active' => false,
            'writes_performed' => false,
        ];
    }

    private function persist(array $records, array $categoryIds): array
    {
        return DB::transaction(function () use ($records, $categoryIds): array {
            $counts = ['created' => 0, 'updated' => 0, 'unchanged' => 0];

            foreach ($records as $record) {
                $values = $this->databaseValues($record, $categoryIds[$record['category_slug']]);
                $product = Product::query()->where('product_code', $record['product_code'])->lockForUpdate()->first();

                if ($product === null) {
                    $product = new Product($values);
                    $product->is_active = false;
                    $product->save();
                    $counts['created']++;

                    continue;
                }

                foreach ($values as $field => $value) {
                    $product->setAttribute($field, $value);
                }

                if ($product->isDirty()) {
                    $product->save();
                    $counts['updated']++;
                } else {
                    $counts['unchanged']++;
                }
            }

            return $counts + [
                'input_records' => count($records),
                'valid_records' => count($records),
                'invalid_records' => 0,
                'requiring_review' => count(array_filter($records, fn (array $record): bool => $record['availability_status'] === 'needs_review')),
                'writes_performed' => true,
            ];
        });
    }

    private function databaseValues(array $record, int $categoryId): array
    {
        $values = $record;
        unset($values['line'], $values['category_slug']);
        $values['category_id'] = $categoryId;

        return array_intersect_key($values, array_flip(self::IMPORT_FIELDS));
    }

    private function wouldChange(Product $product, array $record, array $categoryIds): bool
    {
        foreach ($this->databaseValues($record, $categoryIds[$record['category_slug']] ?? -1) as $field => $value) {
            $current = $product->getAttribute($field);
            if (in_array($field, ['specifications', 'specifications_uncertain', 'specifications_missing', 'source_metadata'], true)) {
                if (is_string($current)) {
                    $current = json_decode($current, true);
                }
                if ($current == $value) {
                    continue;
                }
            } elseif ((string) $current === (string) $value) {
                continue;
            }

            return true;
        }

        return false;
    }

    private function existingByCode(array $codes): array
    {
        if (! Schema::hasTable('products') || ! Schema::hasColumn('products', 'product_code')) {
            return [];
        }

        return Product::query()->whereIn('product_code', $codes)->get()->keyBy('product_code')->all();
    }

    private function categoryIds(): array
    {
        if (! Schema::hasTable('categories')) {
            return [];
        }

        $categoryMap = config('product_master.category_map', []);
        if (! is_array($categoryMap)) {
            return [];
        }

        return DB::table('categories')->whereIn('slug', array_values($categoryMap))
            ->pluck('id', 'slug')->map(fn ($id): int => (int) $id)->all();
    }

    private function schemaReadiness(): array
    {
        $required = ['product_code', 'listing_status', 'availability_status', 'source_product_type',
            'specifications_uncertain', 'specifications_missing', 'source_metadata'];

        if (! Schema::hasTable('products')) {
            return ['products table'];
        }

        return array_values(array_filter($required, fn (string $column): bool => ! Schema::hasColumn('products', $column)));
    }

    private function requiredString(array $source, string $key, int $maxLength, array &$errors): ?string
    {
        $value = $source[$key] ?? null;
        if (! is_string($value) || trim($value) === '') {
            $errors[] = "{$key} wajib berupa string non-kosong";

            return null;
        }

        $value = trim($value);
        if (mb_strlen($value) > $maxLength) {
            $errors[] = "{$key} melebihi batas {$maxLength} karakter";
        }

        return $value;
    }

    private function optionalString(mixed $value, string $key, int $maxLength, array &$errors): ?string
    {
        if ($value === null) {
            return null;
        }
        if (! is_string($value)) {
            $errors[] = "{$key} harus string atau null";

            return null;
        }
        if (mb_strlen($value) > $maxLength) {
            $errors[] = "{$key} melebihi batas {$maxLength} karakter";
        }

        return trim($value) === '' ? null : trim($value);
    }

    private function nonNegativeInteger(mixed $value, string $key, bool $nullable, array &$errors): ?int
    {
        if ($value === null && $nullable) {
            return null;
        }
        if (! is_int($value) || $value < 0) {
            $errors[] = "{$key} harus berupa bilangan bulat non-negatif".($nullable ? ' atau null' : '');

            return null;
        }
        if ($key === 'stok' && $value > 4_294_967_295) {
            $errors[] = 'stok melebihi kapasitas kolom database';
        }

        return $value;
    }

    private function jsonObject(mixed $value, string $key, array &$errors): array
    {
        if (! is_array($value) || ($value !== [] && array_is_list($value))) {
            $errors[] = "{$key} harus berupa object JSON";

            return [];
        }

        return $value;
    }

    private function stringList(mixed $value, string $key, array &$errors): array
    {
        if (! is_array($value) || ! array_is_list($value)) {
            $errors[] = "{$key} harus berupa array JSON";

            return [];
        }
        foreach ($value as $item) {
            if (! is_string($item)) {
                $errors[] = "{$key} hanya boleh berisi string";

                return [];
            }
        }

        return $value;
    }
}
