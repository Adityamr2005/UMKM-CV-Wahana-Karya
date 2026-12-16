<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Services\ProductImportService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use RuntimeException;
use Tests\TestCase;

class ProductImportTest extends TestCase
{
    use RefreshDatabase;

    private string $path;

    private Category $laptop;

    private Category $accessories;

    protected function setUp(): void
    {
        parent::setUp();
        $this->laptop = Category::query()->create(['name' => 'Laptop & Notebook', 'slug' => 'laptop']);
        $this->accessories = Category::query()->create(['name' => 'Aksesoris & Periferal', 'slug' => 'accessories']);
        $this->path = tempnam(sys_get_temp_dir(), 'catalog-iq-products-');
    }

    protected function tearDown(): void
    {
        if (isset($this->path) && is_file($this->path)) {
            unlink($this->path);
        }

        parent::tearDown();
    }

    public function test_valid_jsonl_import_maps_source_fields_and_keeps_uncertainty_private(): void
    {
        $this->writeRecords([$this->record()]);

        $report = app(ProductImportService::class)->import($this->path);
        $product = Product::query()->where('product_code', 'WK-001')->firstOrFail();

        $this->assertSame(1, $report['created']);
        $this->assertSame('LENOVO Example', $product->name);
        $this->assertSame('laptop', $product->category->slug);
        $this->assertSame(1234500, $product->price);
        $this->assertSame(2, $product->stock);
        $this->assertSame(['processor' => 'Example i5'], $product->specifications);
        $this->assertSame(['touch' => 'unconfirmed'], $product->specifications_uncertain);
        $this->assertSame(['screen'], $product->specifications_missing);
        $this->assertSame('Laptop', $product->source_product_type);
        $this->assertSame('Tidak Tayang', $product->listing_status);
        $this->assertSame('on_request', $product->availability_status);
        $this->assertFalse($product->is_active, 'New imports remain unpublished until separately reviewed.');
        $this->assertSame('Example internal review note', $product->source_metadata['source_notes']);
    }

    public function test_category_mapping_covers_explicit_frontend_slugs(): void
    {
        Category::query()->create(['name' => 'PC Desktop & AIO', 'slug' => 'desktop']);
        Category::query()->create(['name' => 'Printer & Scanner', 'slug' => 'printer']);

        $records = [];
        foreach ([
            ['WK-101', 'Laptop', 'laptop'],
            ['WK-102', 'PC AIO', 'desktop'],
            ['WK-103', 'Printer', 'printer'],
            ['WK-104', 'Video Conference', 'accessories'],
            ['WK-105', 'Lensa Kamera', 'accessories'],
        ] as [$id, $type]) {
            $records[] = $this->record(['product_id' => $id, 'tipe' => $type]);
        }
        $this->writeRecords($records);

        $report = app(ProductImportService::class)->import($this->path, true);

        $this->assertSame(5, $report['valid_records']);
        $this->assertContains('Lensa Kamera -> accessories', $report['category_mappings']);
        $this->assertSame(0, Product::query()->count());
    }

    public function test_dry_run_does_not_write_and_reports_proposed_changes(): void
    {
        $this->writeRecords([$this->record(), $this->record(['product_id' => 'WK-002'])]);

        $report = app(ProductImportService::class)->import($this->path, true);

        $this->assertSame(2, $report['input_records']);
        $this->assertSame(2, $report['created']);
        $this->assertFalse($report['writes_performed']);
        $this->assertSame(0, Product::query()->count());
    }

    public function test_verified_v8_fingerprint_applies_all_reviewed_availability_classes(): void
    {
        $statuses = collect(config('product_master.datasets.product_master_v8.availability'))
            ->keyBy('product_code')->map(fn (array $entry): string => $entry['availability_status'])->all();
        $records = [];
        foreach ($statuses as $code => $status) {
            $record = $this->record([
                'product_id' => $code,
                'spesifikasi_dugaan' => in_array($code, ['WK-001', 'WK-002', 'WK-006'], true)
                    ? ['uncertain' => true]
                    : [],
            ]);
            unset($record['availability_status']);
            $records[] = $record;
        }
        $this->writeRecords($records);
        Config::set('product_master.datasets.product_master_v8.sha256', hash_file('sha256', $this->path));

        $report = app(ProductImportService::class)->import($this->path, true);

        $this->assertSame('product_master_v8', $report['dataset_version']);
        $this->assertSame([
            'listed' => 3,
            'on_request' => 5,
            'discontinued' => 2,
            'not_sold' => 1,
            'needs_review' => 0,
        ], $report['availability_breakdown']);
        $this->assertSame(0, $report['requiring_review']);
        $this->assertSame(3, $report['uncertain_specifications']);
        $this->assertSame(8, $report['proposed_public_eligible']);
        $this->assertSame(3, $report['proposed_non_public']);
        $this->assertFalse($report['writes_performed']);
        $this->assertSame(0, Product::query()->count());
    }

    public function test_modified_fingerprint_does_not_inherit_v8_availability_mapping(): void
    {
        $record = $this->record();
        unset($record['availability_status']);
        $this->writeRecords([$record]);

        $report = app(ProductImportService::class)->import($this->path, true);

        $this->assertNull($report['dataset_version']);
        $this->assertSame(1, $report['requiring_review']);
        $this->assertSame(1, $report['availability_breakdown']['needs_review']);
        $this->assertSame(0, $report['proposed_public_eligible']);
    }

    public function test_unknown_product_in_a_recognized_dataset_remains_needs_review(): void
    {
        $known = $this->record(['product_id' => 'WK-003']);
        $unknown = $this->record(['product_id' => 'WK-999']);
        unset($known['availability_status'], $unknown['availability_status']);
        $this->writeRecords([$known, $unknown]);
        Config::set('product_master.datasets', [
            'test_version' => [
                'sha256' => hash_file('sha256', $this->path),
                'provenance' => 'isolated test mapping',
                'availability' => [['product_code' => 'WK-003', 'availability_status' => 'listed']],
            ],
        ]);

        $report = app(ProductImportService::class)->import($this->path, true);

        $this->assertSame(1, $report['availability_breakdown']['listed']);
        $this->assertSame(1, $report['availability_breakdown']['needs_review']);
        $this->assertSame(1, $report['requiring_review']);
    }

    public function test_future_structured_source_availability_works_without_a_version_override(): void
    {
        $record = $this->record(['product_id' => 'WK-100', 'availability_status' => 'listed']);
        $this->writeRecords([$record]);

        $report = app(ProductImportService::class)->import($this->path, true);

        $this->assertNull($report['dataset_version']);
        $this->assertSame(1, $report['availability_breakdown']['listed']);
        $this->assertSame(0, $report['requiring_review']);
    }

    public function test_explicit_source_status_conflicting_with_fingerprinted_mapping_is_rejected(): void
    {
        $record = $this->record(['product_id' => 'WK-003', 'availability_status' => 'not_sold']);
        $this->writeRecords([$record]);
        Config::set('product_master.datasets', [
            'test_version' => [
                'sha256' => hash_file('sha256', $this->path),
                'provenance' => 'isolated test mapping',
                'availability' => [['product_code' => 'WK-003', 'availability_status' => 'listed']],
            ],
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('konflik');
        app(ProductImportService::class)->import($this->path, true);
    }

    public function test_provisional_category_mapping_requires_explicit_import_option(): void
    {
        $record = $this->record(['product_id' => 'WK-104', 'tipe' => 'Video Conference']);
        $this->writeRecords([$record]);

        try {
            app(ProductImportService::class)->import($this->path);
            $this->fail('Provisional source-type mappings must require explicit approval.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('provisional', $exception->getMessage());
        }

        $report = app(ProductImportService::class)->import($this->path, true);
        $this->assertSame(1, count($report['provisional_category_mappings']));

        $imported = app(ProductImportService::class)->import($this->path, false, true);
        $this->assertSame(1, $imported['created']);
        $this->assertSame('Video Conference', Product::query()->where('product_code', 'WK-104')->value('source_product_type'));
    }

    public function test_duplicate_conflicting_and_unknown_mapping_identifiers_are_rejected(): void
    {
        $record = $this->record(['product_id' => 'WK-003']);
        unset($record['availability_status']);
        $this->writeRecords([$record]);
        $base = ['sha256' => hash_file('sha256', $this->path), 'provenance' => 'test'];

        foreach ([
            [
                ['product_code' => 'WK-003', 'availability_status' => 'listed'],
                ['product_code' => 'WK-003', 'availability_status' => 'not_sold'],
            ],
            [['product_code' => 'WK-999', 'availability_status' => 'listed']],
        ] as $mapping) {
            Config::set('product_master.datasets', ['test_version' => $base + ['availability' => $mapping]]);

            try {
                app(ProductImportService::class)->import($this->path, true);
                $this->fail('Invalid mapping must be rejected.');
            } catch (RuntimeException $exception) {
                $this->assertTrue(
                    str_contains($exception->getMessage(), 'duplikat')
                    || str_contains($exception->getMessage(), 'tidak ada'),
                );
            }
        }
    }

    public function test_reimport_is_idempotent_and_preserves_manually_managed_fields_and_ids(): void
    {
        $product = Product::query()->create([
            'category_id' => $this->laptop->id,
            'product_code' => 'WK-001',
            'name' => 'Old imported name',
            'sku' => 'MANUAL-SKU',
            'price' => 100,
            'stock' => 1,
            'image' => 'approved/image.png',
            'short_desc' => 'Approved description',
            'description' => 'Manual description',
            'is_active' => true,
        ]);
        $this->writeRecords([$this->record()]);
        $service = app(ProductImportService::class);

        $first = $service->import($this->path);
        $id = $product->id;
        $this->assertSame(1, $first['updated']);
        $this->assertDatabaseHas('products', [
            'id' => $id,
            'product_code' => 'WK-001',
            'name' => 'LENOVO Example',
            'sku' => 'MANUAL-SKU',
            'image' => 'approved/image.png',
            'short_desc' => 'Approved description',
            'description' => 'Manual description',
            'is_active' => 1,
        ]);

        $second = $service->import($this->path);
        $this->assertSame(1, $second['unchanged']);
        $this->assertSame(1, Product::query()->count());
        $this->assertSame($id, Product::query()->where('product_code', 'WK-001')->value('id'));
    }

    public function test_invalid_json_and_duplicate_identifiers_are_rejected_before_writes(): void
    {
        file_put_contents($this->path, "{bad json}\n".json_encode($this->record())."\n".json_encode($this->record())."\n");

        try {
            app(ProductImportService::class)->import($this->path);
            $this->fail('Invalid input must be rejected.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('baris 1', $exception->getMessage());
            $this->assertStringContainsString('duplikat', $exception->getMessage());
        }

        $this->assertSame(0, Product::query()->count());
    }

    public function test_missing_fields_invalid_money_stock_and_unknown_type_are_rejected(): void
    {
        $invalid = $this->record(['harga_rp' => -1, 'stok' => 1.5, 'tipe' => 'Barang']);
        unset($invalid['nama_produk']);
        $this->writeRecords([$invalid]);

        try {
            app(ProductImportService::class)->import($this->path);
            $this->fail('Invalid product record must be rejected.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('nama_produk', $exception->getMessage());
            $this->assertStringContainsString('harga_rp', $exception->getMessage());
            $this->assertStringContainsString('stok', $exception->getMessage());
            $this->assertStringContainsString('pemetaan kategori', $exception->getMessage());
        }

        $this->assertSame(0, Product::query()->count());
    }

    public function test_import_is_transactional_when_a_save_fails_midway(): void
    {
        $this->writeRecords([
            $this->record(['product_id' => 'WK-201']),
            $this->record(['product_id' => 'WK-202']),
        ]);
        Product::saving(function (Product $product): void {
            if ($product->product_code === 'WK-202') {
                throw new RuntimeException('simulated persistence failure');
            }
        });

        try {
            app(ProductImportService::class)->import($this->path);
            $this->fail('Persistence failure should bubble and roll back.');
        } catch (RuntimeException $exception) {
            $this->assertSame('simulated persistence failure', $exception->getMessage());
        } finally {
            Product::flushEventListeners();
        }

        $this->assertSame(0, Product::query()->count());
    }

    public function test_public_resource_exposes_only_approved_additive_fields(): void
    {
        $product = Product::query()->create([
            'category_id' => $this->laptop->id,
            'product_code' => 'WK-010',
            'name' => 'Public test product',
            'sku' => 'PUBLIC-1',
            'price' => 100,
            'availability_status' => 'on_request',
            'source_metadata' => ['source_notes' => 'must stay private'],
            'specifications_uncertain' => ['screen' => 'uncertain'],
            'is_active' => true,
        ]);

        $this->getJson('/api/v1/products/'.$product->id)->assertOk()
            ->assertJsonPath('data.product_code', 'WK-010')
            ->assertJsonPath('data.availability_status', 'on_request')
            ->assertJsonPath('data.requires_confirmation', true)
            ->assertJsonMissingPath('data.source_metadata')
            ->assertJsonMissingPath('data.specifications_uncertain');

        $uncertainListedProduct = Product::query()->create([
            'category_id' => $this->laptop->id,
            'product_code' => 'WK-011',
            'name' => 'Uncertain but listed product',
            'sku' => 'PUBLIC-UNCERTAIN-1',
            'price' => 100,
            'availability_status' => 'listed',
            'specifications_uncertain' => ['screen' => 'unverified'],
            'is_active' => true,
        ]);

        $this->getJson('/api/v1/products/'.$uncertainListedProduct->id)->assertOk()
            ->assertJsonPath('data.requires_confirmation', true)
            ->assertJsonMissingPath('data.specifications_uncertain');
    }

    private function record(array $overrides = []): array
    {
        return array_replace([
            'product_id' => 'WK-001',
            'nama_produk' => 'LENOVO Example',
            'merek' => 'Lenovo',
            'tipe' => 'Laptop',
            'model' => 'Example model',
            'kategori' => 'Barang',
            'harga_rp' => 1234500,
            'pajak' => 'PPN 12%',
            'stok' => 2,
            'status_katalog_file' => 'Tidak Tayang',
            'status_etalase_23nov2026' => 'Tidak Tayang',
            'perlu_cek_status' => false,
            'spesifikasi' => ['processor' => 'Example i5'],
            'spesifikasi_dugaan' => ['touch' => 'unconfirmed'],
            'spesifikasi_kosong' => ['screen'],
            'sumber_spesifikasi' => ['approved brochure'],
            'tingkat_verifikasi' => 'partial',
            'catatan' => 'Example internal review note',
            'sumber_data' => 'Example catalogue',
            'availability_status' => 'on_request',
        ], $overrides);
    }

    private function writeRecords(array $records): void
    {
        file_put_contents($this->path, implode("\n", array_map(
            fn (array $record): string => json_encode($record, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
            $records,
        ))."\n");
    }
}
