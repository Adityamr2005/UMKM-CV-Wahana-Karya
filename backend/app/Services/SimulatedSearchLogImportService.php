<?php

namespace App\Services;

use App\Models\SimulatedSearchLog;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

class SimulatedSearchLogImportService
{
    public function __construct(private AnalyticsDatasetReader $reader, private ProductCatalogService $catalog) {}

    public function run(string $path, bool $execute = false): array
    {
        $dataset = $this->reader->read($path);
        $metadata = $dataset['metadata'];
        $seen = [];
        $prepared = [];
        $errors = [];
        foreach ($dataset['records'] as $index => $row) {
            $line = $index + 1;
            if (! is_array($row)) {
                $errors[] = "record {$line}: harus berupa object";

                continue;
            }
            $id = trim((string) ($row['search_id'] ?? $row['source_search_id'] ?? ''));
            $query = trim((string) ($row['query'] ?? ''));
            $category = $row['category_filter'] ?? null;
            $sort = $row['sort_by'] ?? null;
            $device = $row['device'] ?? null;
            $label = (string) ($row['data_source'] ?? 'simulasi');
            $timestamp = $row['timestamp_utc'] ?? null;
            $timezone = $row['source_timezone'] ?? null;
            $rowErrors = [];
            if ($id === '' || mb_strlen($id) > 120) {
                $rowErrors[] = 'search_id wajib, maks 120 karakter';
            }
            if (isset($seen[$id])) {
                $rowErrors[] = 'search_id duplikat';
            }
            $seen[$id] = true;
            if ($query === '' || mb_strlen($query) > 120) {
                $rowErrors[] = 'query wajib, maks 120 karakter';
            }
            if (! in_array($category, ['all', 'laptop', 'desktop', 'networking', 'printer', 'server', 'accessories'], true)) {
                $rowErrors[] = 'category_filter tidak valid';
            }
            if (! in_array($sort, ['default', 'price_asc', 'price_desc', 'name_asc'], true)) {
                $rowErrors[] = 'sort_by tidak valid';
            }
            if (! in_array($device, ['desktop', 'mobile', 'tablet'], true)) {
                $rowErrors[] = 'device tidak valid';
            }
            if (! in_array(mb_strtolower($label), ['simulated', 'simulasi'], true)) {
                $rowErrors[] = 'source harus simulasi';
            }
            if (! is_string($timestamp) || ! $this->isUtc($timestamp)) {
                $rowErrors[] = 'timestamp_utc harus ISO-8601 UTC';
            }
            if ($rowErrors !== []) {
                foreach ($rowErrors as $error) {
                    $errors[] = "record {$line}: {$error}";
                }

                continue;
            }
            $matches = $this->catalog->search(['search' => $query, 'category' => $category, 'sort_by' => $sort]);
            $matches = $matches->unique('id')->values();
            $codes = $matches->pluck('product_code')->filter()->unique()->values()->all();
            $prepared[] = [
                'source_dataset_id' => $metadata['dataset_id'], 'source_search_id' => $id,
                'source_label' => $label, 'query' => $query, 'category_filter' => $category,
                'sort_by' => $sort, 'device' => $device, 'results_count' => $matches->count(),
                'matched_product_codes' => $codes, 'converted_to_inquiry' => null,
                'source_timestamp_original' => $row['timestamp_original'] ?? null,
                'source_timezone' => (string) $timezone, 'timestamp_utc' => $timestamp,
                'import_provenance' => $this->reader->provenance($metadata, $dataset['file_sha256']),
            ];
        }
        if ($errors !== []) {
            return ['input_records' => count($dataset['records']), 'valid_records' => count($prepared), 'invalid_records' => count($errors), 'errors' => $errors, 'writes_performed' => false, 'schema_ready' => Schema::hasTable('simulated_search_logs')];
        }
        $counts = ['created' => 0, 'updated' => 0, 'unchanged' => 0, 'skipped' => 0];
        $ready = Schema::hasTable('simulated_search_logs');
        if ($ready) {
            foreach ($prepared as $record) {
                $existing = SimulatedSearchLog::query()->where('source_dataset_id', $record['source_dataset_id'])->where('source_search_id', $record['source_search_id'])->first();
                if (! $existing) {
                    $counts['created']++;
                } elseif ($existing->only(array_keys($record)) === $record) {
                    $counts['unchanged']++;
                } else {
                    $counts['updated']++;
                }
            }
        }
        if ($execute && ! $ready) {
            throw new RuntimeException('Tabel simulated_search_logs belum tersedia; jalankan migrasi hanya setelah mendapat persetujuan.');
        }
        if ($execute) {
            DB::transaction(function () use ($prepared): void {
                foreach ($prepared as $record) {
                    SimulatedSearchLog::query()->updateOrCreate(['source_dataset_id' => $record['source_dataset_id'], 'source_search_id' => $record['source_search_id']], $record);
                }
            });
        }

        return ['input_records' => count($dataset['records']), 'valid_records' => count($prepared), 'invalid_records' => 0, 'errors' => [], 'schema_ready' => $ready, 'writes_performed' => $execute, 'validated_searches' => count($prepared), 'successful_searches' => count(array_filter($prepared, fn ($r) => $r['results_count'] > 0)), 'zero_result_searches' => count(array_filter($prepared, fn ($r) => $r['results_count'] === 0)), 'total_matching_products' => array_sum(array_column($prepared, 'results_count')), 'average_results_per_search' => count($prepared) ? round(array_sum(array_column($prepared, 'results_count')) / count($prepared), 2) : null, 'counts' => $counts];
    }

    private function isUtc(string $value): bool
    {
        try {
            $date = new \DateTimeImmutable($value);

            return preg_match('/(?:Z|\+00:00)$/i', $value) === 1 && $date->getOffset() === 0;
        } catch (\Throwable) {
            return false;
        }
    }
}
