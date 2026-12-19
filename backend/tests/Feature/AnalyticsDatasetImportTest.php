<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\SearchLog;
use App\Models\SimulatedSearchLog;
use App\Services\AnalyticsService;
use App\Services\OrderImportService;
use App\Services\ProductCatalogService;
use App\Services\SimulatedSearchLogImportService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AnalyticsDatasetImportTest extends TestCase
{
    use RefreshDatabase;

    private function dataset(array $records, string $name, string $datasetId = 'test-dataset', string $filename = 'fixture.xlsx', string $fingerprint = ''): string
    {
        $path = storage_path('framework/testing/'.$name.'.json');
        @mkdir(dirname($path), 0777, true);
        file_put_contents($path, json_encode(['schema_version' => 1, 'metadata' => ['dataset_id' => $datasetId, 'source_filename' => $filename, 'source_fingerprint' => $fingerprint ?: str_repeat('a', 64)], 'records' => $records], JSON_THROW_ON_ERROR));

        return $path;
    }

    public function test_search_dry_run_recalculates_public_matches_without_writing(): void
    {
        $category = Category::query()->create(['name' => 'Laptop & Notebook', 'slug' => 'laptop']);
        Product::query()->create(['category_id' => $category->id, 'product_code' => 'WK-TEST', 'name' => 'Fixture Laptop', 'brand' => 'Example', 'sku' => 'F-1', 'price' => 10, 'is_active' => true, 'availability_status' => 'listed']);
        Product::query()->create(['category_id' => $category->id, 'name' => 'Hidden Laptop', 'brand' => 'Example', 'sku' => 'F-2', 'price' => 10, 'is_active' => false, 'availability_status' => 'listed']);
        $this->assertCount(1, app(ProductCatalogService::class)->search(['search' => 'laptop', 'category' => 'all', 'sort_by' => 'default']));
        SearchLog::query()->create(['query' => 'existing', 'category_filter' => 'all', 'results_count' => 1]);
        $path = $this->dataset([['search_id' => 'S-1', 'query' => 'laptop', 'category_filter' => 'all', 'sort_by' => 'default', 'device' => 'desktop', 'data_source' => 'simulasi', 'timestamp_utc' => '2026-12-01T02:00:00Z']], 'search-fixture');
        $report = app(SimulatedSearchLogImportService::class)->run($path);
        $this->assertSame(1, $report['successful_searches']);
        $this->assertSame(1, $report['total_matching_products']);
        $this->assertFalse($report['writes_performed']);
        $this->assertSame(1, SearchLog::query()->count());
        $this->assertSame(0, SimulatedSearchLog::query()->count());
    }

    public function test_order_dry_run_keeps_actual_and_simulated_amounts_separate(): void
    {
        $records = [];
        foreach ([['actual', 'ORD-A', 1100, 0.11], ['simulated', 'ORD-S', 1200, 0.12]] as [$type,$id,$tax,$rate]) {
            $records[] = ['source_type' => $type, 'source_order_id' => $id, 'source_label' => $type, 'order_timestamp_utc' => '2026-12-01T01:00:00Z', 'source_timezone' => 'WITA', 'subtotal_amount' => 10000, 'shipping_amount' => 0, 'tax_amount' => $tax, 'tax_rate' => $rate, 'total_amount' => 10000 + $tax, 'quantity' => 1, 'product_match_status' => 'unmatched', 'shipment_start_date' => '2026-12-01'];
        }
        $report = app(OrderImportService::class)->run($this->dataset($records, 'orders-fixture'));
        $this->assertSame(1, $report['actual']['orders']);
        $this->assertSame(1, $report['simulated']['orders']);
        $this->assertSame(11100, $report['actual']['total']);
        $this->assertSame(11200, $report['simulated']['total']);
        $this->assertFalse($report['writes_performed']);
        $this->assertSame(0, Order::query()->count());
    }

    public function test_order_validation_rejects_invalid_tax_and_ambiguous_timestamp_atomically(): void
    {
        $record = ['source_type' => 'actual', 'source_order_id' => 'ORD-X', 'source_label' => 'real', 'order_timestamp_utc' => '2026-12-01 09:00:00', 'subtotal_amount' => 10000, 'shipping_amount' => 0, 'tax_amount' => 1200, 'tax_rate' => 0.12, 'total_amount' => 11200, 'quantity' => 1];
        $report = app(OrderImportService::class)->run($this->dataset([$record], 'invalid-order-fixture'));
        $this->assertSame(0, $report['valid_records']);
        $this->assertGreaterThan(0, $report['invalid_records']);
        $this->assertFalse($report['writes_performed']);
        $this->assertSame(0, Order::query()->count());
    }

    public function test_search_execute_persists_separately_and_reimport_revision_does_not_duplicate(): void
    {
        $category = Category::query()->create(['name' => 'Laptop & Notebook', 'slug' => 'laptop']);
        Product::query()->create(['category_id' => $category->id, 'product_code' => 'WK-PERSIST', 'name' => 'Fixture Laptop', 'sku' => 'F-PERSIST', 'price' => 100, 'is_active' => true, 'availability_status' => 'listed']);
        SearchLog::query()->create(['query' => 'runtime only', 'category_filter' => 'all', 'results_count' => 0]);
        $record = ['search_id' => 'SRC-1', 'query' => 'laptop', 'category_filter' => 'all', 'sort_by' => 'default', 'device' => 'mobile', 'data_source' => 'simulasi', 'timestamp_utc' => '2026-12-01T02:00:00Z', 'timestamp_original' => '2026-12-01 09:00:00'];
        $first = app(SimulatedSearchLogImportService::class)->run($this->dataset([$record], 'search-execute-a'), true);
        $second = app(SimulatedSearchLogImportService::class)->run($this->dataset([$record], 'search-execute-b', 'test-dataset', 'revised-name.json', str_repeat('b', 64)), true);

        $this->assertSame(1, $first['counts']['created']);
        $this->assertSame(1, $second['counts']['updated']);
        $this->assertSame(1, SimulatedSearchLog::query()->count());
        $this->assertSame(['WK-PERSIST'], SimulatedSearchLog::query()->firstOrFail()->matched_product_codes);
        $this->assertSame(1, SimulatedSearchLog::query()->firstOrFail()->results_count);
        $this->assertSame('2026-12-01 02:00:00', SimulatedSearchLog::query()->firstOrFail()->timestamp_utc->utc()->format('Y-m-d H:i:s'));
        $this->assertSame('2026-12-01 09:00:00', SimulatedSearchLog::query()->firstOrFail()->source_timestamp_original);
        $this->assertSame(1, SearchLog::query()->count());
        $this->assertSame('runtime only', SearchLog::query()->firstOrFail()->query);
        $this->assertSame(1, Product::query()->count());
        $analytics = app(AnalyticsService::class)->summary()['search_analytics'];
        $this->assertSame(1, $analytics['actual']['total_searches']);
        $this->assertSame(1, $analytics['simulated']['total_searches']);
    }

    public function test_conflicting_search_duplicate_ids_block_all_writes(): void
    {
        $record = ['search_id' => 'DUP', 'query' => 'zero', 'category_filter' => 'all', 'sort_by' => 'default', 'device' => 'mobile', 'data_source' => 'simulasi', 'timestamp_utc' => '2026-12-01T02:00:00Z'];
        $conflict = [...$record, 'query' => 'different'];
        $report = app(SimulatedSearchLogImportService::class)->run($this->dataset([$record, $conflict], 'search-conflict'), true);
        $this->assertSame(2, $report['input_records']);
        $this->assertSame(1, $report['invalid_records']);
        $this->assertFalse($report['writes_performed']);
        $this->assertSame(0, SimulatedSearchLog::query()->count());
    }

    public function test_conflicting_order_source_ids_block_all_writes(): void
    {
        $first = $this->orderRecord('actual', 'ORD-DUP', 0.11, 1100, 'unmatched');
        $second = [...$first, 'total_amount' => 12000];
        $report = app(OrderImportService::class)->run($this->dataset([$first, $second], 'orders-conflict'), true);
        $this->assertSame(1, $report['valid_records']);
        $this->assertGreaterThan(0, $report['invalid_records']);
        $this->assertFalse($report['writes_performed']);
        $this->assertSame(0, Order::query()->count());
    }

    public function test_search_import_rolls_back_when_a_later_persistence_fails(): void
    {
        SimulatedSearchLog::creating(function ($log): void {
            if ($log->source_search_id === 'S-FAIL') {
                throw new \RuntimeException('simulated search persistence failure');
            }
        });
        $record = ['query' => 'no-match', 'category_filter' => 'all', 'sort_by' => 'default', 'device' => 'mobile', 'data_source' => 'simulasi', 'timestamp_utc' => '2026-12-01T02:00:00Z'];
        $records = [[...$record, 'search_id' => 'S-OK'], [...$record, 'search_id' => 'S-FAIL']];
        try {
            app(SimulatedSearchLogImportService::class)->run($this->dataset($records, 'search-rollback'), true);
            $this->fail('Expected simulated persistence failure.');
        } catch (\RuntimeException $exception) {
            $this->assertSame('simulated search persistence failure', $exception->getMessage());
        } finally {
            SimulatedSearchLog::flushEventListeners();
        }
        $this->assertSame(0, SimulatedSearchLog::query()->count());
    }

    public function test_order_execute_persists_actual_and_simulated_with_nullable_unconfirmed_product_links(): void
    {
        $category = Category::query()->create(['name' => 'Accessories', 'slug' => 'accessories']);
        Product::query()->create(['category_id' => $category->id, 'product_code' => 'WK-TENTATIVE', 'name' => 'Historical product', 'sku' => 'H-1', 'price' => 100, 'is_active' => false, 'availability_status' => 'discontinued']);
        $records = [
            $this->orderRecord('actual', 'ORD-A', 0.11, 1100, 'tentative', 'WK-TENTATIVE'),
            $this->orderRecord('simulated', 'ORD-S', 0.12, 1200, 'unmatched', 'WK-UNKNOWN'),
        ];
        $report = app(OrderImportService::class)->run($this->dataset($records, 'orders-execute'), true);
        $this->assertSame(2, $report['counts']['created']);
        $this->assertSame(2, Order::query()->count());
        $this->assertSame(2, OrderItem::query()->count());
        $this->assertNull(Order::actual()->firstOrFail()->items()->firstOrFail()->product_id);
        $this->assertNull(Order::simulated()->firstOrFail()->items()->firstOrFail()->product_id);
        $this->assertSame('WK-TENTATIVE', Order::actual()->firstOrFail()->items()->firstOrFail()->source_product_code);
        $this->assertSame('2026-12-01', Order::actual()->firstOrFail()->shipment_start_date->format('Y-m-d'));
        $this->assertSame('2026-12-01 01:00:00', Order::actual()->firstOrFail()->order_timestamp_utc->utc()->format('Y-m-d H:i:s'));
        $this->assertSame(1, Product::query()->count());
    }

    public function test_order_reimport_is_idempotent_across_filename_and_fingerprint_revision(): void
    {
        $record = $this->orderRecord('actual', 'ORD-IDEMPOTENT', 0.11, 1100, 'unmatched');
        $service = app(OrderImportService::class);
        $service->run($this->dataset([$record], 'orders-revision-a'), true);
        $service->run($this->dataset([$record], 'orders-revision-b', 'test-dataset', 'new-file.json', str_repeat('c', 64)), true);
        $this->assertSame(1, Order::query()->count());
        $this->assertSame(1, OrderItem::query()->count());
    }

    public function test_order_import_rolls_back_every_record_when_a_later_item_write_fails(): void
    {
        OrderItem::creating(function ($item): void {
            if ($item->source_item_id === 'fail') {
                throw new \RuntimeException('simulated persistence failure');
            }
        });
        $first = $this->orderRecord('actual', 'ORD-ROLLBACK-1', 0.11, 1100, 'unmatched');
        $second = [...$this->orderRecord('actual', 'ORD-ROLLBACK-2', 0.11, 1100, 'unmatched'), 'source_item_id' => 'fail'];
        try {
            app(OrderImportService::class)->run($this->dataset([$first, $second], 'orders-rollback'), true);
            $this->fail('Expected simulated persistence failure.');
        } catch (\RuntimeException $exception) {
            $this->assertSame('simulated persistence failure', $exception->getMessage());
        } finally {
            OrderItem::flushEventListeners();
        }
        $this->assertSame(0, Order::query()->count());
        $this->assertSame(0, OrderItem::query()->count());
    }

    public function test_summary_keeps_order_metrics_null_until_import_and_separates_sources_after_import(): void
    {
        $summary = app(AnalyticsService::class)->summary();
        $this->assertNull($summary['stats']['actual_orders_count']);
        $this->assertNull($summary['stats']['simulated_orders_count']);
        $this->assertFalse($summary['data_availability']['orders']);
        $this->assertSame(0, $summary['search_analytics']['simulated']['total_searches']);
        $this->assertNull($summary['search_analytics']['simulated']['search_success_rate']);
        $this->assertNull($summary['search_analytics']['simulated']['zero_result_rate']);
        app(OrderImportService::class)->run($this->dataset([
            $this->orderRecord('actual', 'ORD-METRIC-A', 0.11, 1100, 'unmatched'),
            $this->orderRecord('simulated', 'ORD-METRIC-S', 0.12, 1200, 'unverified'),
        ], 'orders-metrics'), true);
        $summary = app(AnalyticsService::class)->summary();
        $this->assertSame(1, $summary['stats']['actual_orders_count']);
        $this->assertSame(1, $summary['stats']['simulated_orders_count']);
        $this->assertSame(11100, $summary['transaction_analytics']['actual']['order_value']);
        $this->assertSame(11200, $summary['transaction_analytics']['simulated']['order_value']);
        $this->assertTrue($summary['data_availability']['orders']);
    }

    private function orderRecord(string $type, string $id, float $rate, int $tax, string $match, ?string $code = null): array
    {
        return ['source_type' => $type, 'source_order_id' => $id, 'source_label' => $type, 'order_timestamp_utc' => '2026-12-01T01:00:00Z', 'estimated_arrival_utc' => '2026-12-03T01:00:00Z', 'source_timezone' => 'WITA', 'subtotal_amount' => 10000, 'shipping_amount' => 0, 'tax_amount' => $tax, 'tax_rate' => $rate, 'total_amount' => 10000 + $tax, 'quantity' => 1, 'product_match_status' => $match, 'product_code' => $code, 'shipment_start_date' => '2026-12-01', 'requested_arrival_date' => '2026-12-04'];
    }
}
