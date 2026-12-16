<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Services\ProductVisibilityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use RuntimeException;
use Tests\TestCase;

class ProductVisibilityTest extends TestCase
{
    use RefreshDatabase;

    private string $path;

    private Category $laptop;

    private array $mapping;

    protected function setUp(): void
    {
        parent::setUp();
        $this->laptop = Category::query()->create(['name' => 'Laptop & Notebook', 'slug' => 'laptop']);
        $this->path = tempnam(sys_get_temp_dir(), 'catalog-iq-visibility-');
        $this->mapping = collect(config('product_master.datasets.product_master_v8.availability'))
            ->keyBy('product_code')->map(fn (array $entry): string => $entry['availability_status'])->all();
        $this->configureDataset($this->mapping);
    }

    protected function tearDown(): void
    {
        if (isset($this->path) && is_file($this->path)) {
            unlink($this->path);
        }

        parent::tearDown();
    }

    public function test_publication_dry_run_reports_changes_without_writing(): void
    {
        $this->createProducts($this->mapping);

        $report = app(ProductVisibilityService::class)->publish($this->path, 'test_version', true);

        $this->assertSame(8, $report['proposed_public_eligible']);
        $this->assertSame(3, $report['proposed_non_public']);
        $this->assertCount(8, $report['activate']);
        $this->assertSame([], $report['active_non_public_conflicts']);
        $this->assertFalse($report['writes_performed']);
        $this->assertSame(0, Product::query()->where('is_active', true)->count());
    }

    public function test_publication_is_scoped_and_idempotently_activates_only_eligible_products(): void
    {
        $this->createProducts($this->mapping);
        $unrelated = Product::query()->create([
            'category_id' => $this->laptop->id,
            'product_code' => 'UNRELATED-1',
            'name' => 'Unrelated manually managed product',
            'availability_status' => null,
            'is_active' => true,
        ]);
        $service = app(ProductVisibilityService::class);

        $first = $service->publish($this->path, 'test_version');
        $second = $service->publish($this->path, 'test_version');

        $this->assertSame(8, $first['published']);
        $this->assertTrue($first['writes_performed']);
        $this->assertSame(0, $second['published']);
        $this->assertSame(11, $second['already_correct']);
        $this->assertSame(8, Product::query()->where('is_active', true)->whereNotNull('availability_status')->count());
        $this->assertSame(9, Product::query()->public()->count(), 'Unclassified legacy products retain their existing public behavior.');
        $this->assertTrue($unrelated->fresh()->is_active);

        foreach (['WK-005', 'WK-006', 'WK-008'] as $code) {
            $this->assertFalse(Product::query()->where('product_code', $code)->value('is_active'));
        }
    }

    public function test_active_non_public_conflict_aborts_until_explicit_remediation(): void
    {
        $this->createProducts($this->mapping, ['WK-005' => true]);
        $service = app(ProductVisibilityService::class);

        try {
            $service->publish($this->path, 'test_version');
            $this->fail('Publication must report and reject an active non-public record.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('masih aktif', $exception->getMessage());
        }
        $this->assertSame(1, Product::query()->where('is_active', true)->count());

        $preview = $service->publish($this->path, 'test_version', true, true);
        $this->assertSame(['WK-005'], $preview['deactivate_conflicts']);
        $result = $service->publish($this->path, 'test_version', false, true);

        $this->assertSame(8, $result['published']);
        $this->assertSame(1, $result['deactivated_conflicts']);
        $this->assertFalse(Product::query()->where('product_code', 'WK-005')->value('is_active'));
    }

    public function test_needs_review_is_never_published(): void
    {
        $statuses = ['WK-001' => 'needs_review', 'WK-002' => 'on_request'];
        $this->configureDataset($statuses);
        $this->createProducts($statuses);

        $report = app(ProductVisibilityService::class)->publish($this->path, 'test_version');

        $this->assertSame(1, $report['published']);
        $this->assertFalse(Product::query()->where('product_code', 'WK-001')->value('is_active'));
        $this->assertTrue(Product::query()->where('product_code', 'WK-002')->value('is_active'));
    }

    public function test_status_conflicts_and_unapproved_fingerprints_block_publication(): void
    {
        $this->createProducts($this->mapping);
        Product::query()->where('product_code', 'WK-003')->update(['availability_status' => 'not_sold']);

        try {
            app(ProductVisibilityService::class)->publish($this->path, 'test_version');
            $this->fail('A persisted classification mismatch must stop publication.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('berbeda', $exception->getMessage());
        }

        file_put_contents($this->path, "{\"product_id\":\"WK-003\"}\n");
        try {
            app(ProductVisibilityService::class)->publish($this->path, 'test_version', true);
            $this->fail('A modified dataset fingerprint must not publish.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('Fingerprint', $exception->getMessage());
        }
    }

    public function test_publication_transaction_rolls_back_if_a_save_fails(): void
    {
        $this->createProducts($this->mapping);
        Product::saving(function (Product $product): void {
            if ($product->product_code === 'WK-004') {
                throw new RuntimeException('simulated publication failure');
            }
        });

        try {
            app(ProductVisibilityService::class)->publish($this->path, 'test_version');
            $this->fail('A persistence error must roll back all publication changes.');
        } catch (RuntimeException $exception) {
            $this->assertSame('simulated publication failure', $exception->getMessage());
        } finally {
            Product::flushEventListeners();
        }

        $this->assertSame(0, Product::query()->where('is_active', true)->count());
    }

    public function test_catalog_api_hides_active_discontinued_and_not_sold_products(): void
    {
        $this->createProducts($this->mapping, ['WK-005' => true, 'WK-003' => true]);

        $response = $this->getJson('/api/v1/products')->assertOk();

        $codes = collect($response->json('data'))->pluck('product_code')->all();
        $this->assertContains('WK-003', $codes);
        $this->assertNotContains('WK-005', $codes);
        $this->assertNotContains('WK-008', $codes);

        foreach (['WK-005', 'WK-006', 'WK-008'] as $code) {
            $id = Product::query()->where('product_code', $code)->value('id');
            $this->getJson('/api/v1/products/'.$id)->assertNotFound();
            $this->getJson('/api/products/'.$id)->assertNotFound();
        }
    }

    private function configureDataset(array $availability): void
    {
        $codes = array_keys($availability);
        $jsonl = implode("\n", array_map(
            fn (string $code): string => json_encode(['product_id' => $code], JSON_THROW_ON_ERROR),
            $codes,
        ))."\n";
        file_put_contents($this->path, $jsonl);
        Config::set('product_master.datasets', [
            'test_version' => [
                'sha256' => hash_file('sha256', $this->path),
                'provenance' => 'isolated test mapping',
                'availability' => array_map(
                    fn (string $code, string $status): array => ['product_code' => $code, 'availability_status' => $status],
                    $codes,
                    array_values($availability),
                ),
            ],
        ]);
    }

    private function createProducts(array $availability, array $active = []): void
    {
        foreach ($availability as $code => $status) {
            Product::query()->create([
                'category_id' => $this->laptop->id,
                'product_code' => $code,
                'name' => 'Fixture '.$code,
                'availability_status' => $status,
                'is_active' => $active[$code] ?? false,
            ]);
        }
    }
}
