<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class CatalogApiTest extends TestCase
{
    use RefreshDatabase;

    private Category $laptop;

    private Category $desktop;

    protected function setUp(): void
    {
        parent::setUp();

        $this->laptop = Category::query()->create(['name' => 'Laptop & Notebook', 'slug' => 'laptop']);
        $this->desktop = Category::query()->create(['name' => 'PC Desktop & AIO', 'slug' => 'desktop']);
    }

    public function test_health_response_matches_frontend_contract(): void
    {
        $response = $this->getJson('/api/health')->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('message', 'Laravel API connected successfully')
            ->assertJsonStructure(['status', 'message', 'timestamp']);
        Carbon::parse($response->json('timestamp'));
    }

    public function test_v1_health_uses_standard_envelope(): void
    {
        $this->getJson('/api/v1/health')->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.service', 'Catalog IQ API')
            ->assertJsonPath('data.version', 'v1')
            ->assertJsonStructure(['data' => ['timestamp']]);
    }

    public function test_v1_product_collection_and_detail_use_snake_case_contract(): void
    {
        $product = $this->product($this->laptop, [
            'name' => 'V1 Contract Product',
            'product_code' => 'WK-010',
        ]);

        $this->getJson('/api/v1/products')->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.0.id', $product->id)
            ->assertJsonPath('data.0.product_code', 'WK-010')
            ->assertJsonPath('data.0.category_name', 'Laptop & Notebook')
            ->assertJsonPath('data.0.price_formatted', 'Rp 1.000.000')
            ->assertJsonMissingPath('data.0.categoryName');

        $this->getJson('/api/v1/products/'.$product->id)->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.name', 'V1 Contract Product');
    }

    public function test_v1_errors_follow_standard_contract(): void
    {
        $this->getJson('/api/v1/products?sort_by=unsupported')->assertUnprocessable()
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('code', 'validation_error')
            ->assertJsonPath('message', 'Validation failed.')
            ->assertJsonStructure(['errors' => ['sort_by']]);

        $this->getJson('/api/v1/products/999999')->assertNotFound()
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('code', 'not_found');
    }

    public function test_product_code_is_nullable_but_unique_when_present(): void
    {
        $this->product($this->laptop, ['product_code' => 'WK-010']);
        $this->product($this->desktop, ['sku' => 'TEST-NULL-CODE', 'product_code' => null]);

        $this->expectException(QueryException::class);
        $this->product($this->desktop, ['sku' => 'TEST-DUP-CODE', 'product_code' => 'WK-010']);
    }

    public function test_product_list_has_frontend_fields_and_no_pagination_envelope(): void
    {
        $this->product($this->laptop, ['name' => 'Contract Laptop']);

        $response = $this->getJson('/api/products')->assertOk()->assertJsonPath('success', true);
        $response->assertJsonPath('data.0.name', 'Contract Laptop')
            ->assertJsonPath('data.0.category', 'laptop')
            ->assertJsonPath('data.0.categoryName', 'Laptop & Notebook')
            ->assertJsonPath('data.0.priceFormatted', 'Rp 1.000.000')
            ->assertJsonStructure(['data' => [['id', 'name', 'category', 'categoryName', 'brand', 'sku', 'price', 'priceFormatted', 'stock', 'stockStatus', 'tkdnStatus', 'image', 'shortDesc', 'description', 'specifications', 'features', 'tags']]])
            ->assertJsonMissingPath('meta');
    }

    public function test_public_resources_present_uncertain_specs_and_add_legacy_product_code_safely(): void
    {
        $product = $this->product($this->laptop, [
            'name' => 'Example M365B bundle',
            'product_code' => 'WK-010',
            'availability_status' => 'on_request',
            'specifications' => [
                'software' => 'M365B license from Pak Dwi',
                'regional_note' => 'Garansi dari referensi brosur Epson luar negeri.',
            ],
            'specifications_uncertain' => ['software' => 'Belum terverifikasi'],
            'source_metadata' => ['private_note' => 'never public'],
        ]);

        $legacy = $this->getJson('/api/products')->assertOk()
            ->assertJsonPath('data.0.id', $product->id)
            ->assertJsonPath('data.0.productCode', 'WK-010')
            ->assertJsonPath('data.0.availabilityStatus', 'on_request')
            ->assertJsonPath('data.0.requiresConfirmation', true)
            ->assertJsonPath('data.0.specifications.software', 'Perlu konfirmasi.')
            ->assertJsonPath('data.0.specifications.regional_note', 'Garansi dari informasi regional; ketentuan lokal perlu dikonfirmasi.')
            ->assertJsonMissingPath('data.0.source_metadata');
        $legacy->assertDontSee('Pak Dwi')->assertDontSee('never public');

        $this->getJson('/api/v1/products/'.$product->id)->assertOk()
            ->assertJsonPath('data.name', 'Example M365B bundle (paket perlu dikonfirmasi)')
            ->assertJsonPath('data.specifications.software', 'Perlu konfirmasi.');
    }

    public function test_legacy_and_versioned_search_log_limits_share_the_same_ip_bucket(): void
    {
        for ($attempt = 0; $attempt < 30; $attempt++) {
            $path = $attempt % 2 === 0 ? '/api/analytics/search-logs' : '/api/v1/analytics/search-logs';
            $this->postJson($path, [
                'query' => 'rate limit '.$attempt,
                'category_filter' => 'all',
                'results_count' => 0,
            ])->assertCreated();
        }

        $this->postJson('/api/analytics/search-logs', [
            'query' => 'one too many', 'category_filter' => 'all', 'results_count' => 0,
        ])->assertTooManyRequests()->assertHeader('Retry-After');
    }

    public function test_product_detail_is_a_raw_product_and_unknown_product_is_404(): void
    {
        $product = $this->product($this->laptop, ['name' => 'Detail Laptop']);
        $this->getJson('/api/products/'.$product->id)->assertOk()->assertJsonPath('name', 'Detail Laptop')->assertJsonMissingPath('data');
        $this->getJson('/api/products/999999')->assertNotFound();
    }

    public function test_inactive_products_are_hidden_from_listing_and_detail(): void
    {
        $product = $this->product($this->laptop, ['is_active' => false]);
        $this->getJson('/api/products')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/products/'.$product->id)->assertNotFound();
    }

    public function test_search_matches_product_fields_and_category(): void
    {
        $match = $this->product($this->laptop, ['name' => 'Example business notebook', 'brand' => 'Northwind', 'tags' => ['portable']]);
        $this->product($this->desktop, ['name' => 'Office tower']);

        $this->getJson('/api/products?search=Northwind')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $match->id);
        $this->getJson('/api/products?search=portable')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/products?search=notebook&category=laptop')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/products?search=notebook&category=desktop')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_category_all_and_filtering_work(): void
    {
        $this->product($this->laptop);
        $this->product($this->desktop, ['sku' => 'DEMO-2']);

        $this->getJson('/api/products?category=laptop')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.category', 'laptop');
        $this->getJson('/api/products?category=all')->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_frontend_sort_values_are_deterministic_and_null_prices_last(): void
    {
        $this->product($this->laptop, ['name' => 'Bravo', 'price' => 200]);
        $this->product($this->laptop, ['name' => 'Alpha', 'price' => 100, 'sku' => 'DEMO-2']);
        $this->product($this->laptop, ['name' => 'Charlie', 'price' => null, 'sku' => 'DEMO-3']);

        $this->getJson('/api/products?sort_by=price_asc')->assertOk()->assertJsonPath('data.0.name', 'Alpha')->assertJsonPath('data.2.name', 'Charlie');
        $this->getJson('/api/products?sort_by=price_desc')->assertOk()->assertJsonPath('data.0.name', 'Bravo');
        $this->getJson('/api/products?sort_by=name_asc')->assertOk()->assertJsonPath('data.0.name', 'Alpha');
        $this->getJson('/api/products?sort_by=default')->assertOk()->assertJsonPath('data.0.name', 'Bravo');
    }

    public function test_empty_search_returns_empty_array(): void
    {
        $this->getJson('/api/products?search=does-not-exist')->assertOk()->assertJsonPath('data', []);
    }

    public function test_categories_match_frontend_ids_and_include_virtual_all(): void
    {
        $this->getJson('/api/categories')->assertOk()->assertJsonPath('success', true)->assertJsonPath('data.0.id', 'all')
            ->assertJsonPath('data.1.id', 'laptop')->assertJsonPath('data.1.name', 'Laptop & Notebook')
            ->assertJsonPath('data.2.id', 'desktop');
    }

    public function test_search_log_persists_recomputed_results_and_server_timestamp(): void
    {
        $this->product($this->laptop, ['name' => 'Laptop for logging']);

        $this->postJson('/api/analytics/search-logs', [
            'query' => ' Laptop ', 'category_filter' => 'laptop', 'results_count' => 999, 'timestamp' => '2000-01-01T00:00:00Z',
        ])->assertCreated()->assertJsonPath('data.query', 'Laptop')->assertJsonPath('data.results_count', 1)
            ->assertJsonStructure(['data' => ['created_at']]);

        $this->assertNotSame('2000-01-01T00:00:00Z', $this->getJson('/api/health')->json('timestamp'));

        $this->assertDatabaseHas('search_logs', ['query' => 'Laptop', 'category_filter' => 'laptop', 'results_count' => 1]);
    }

    public function test_zero_result_search_is_logged(): void
    {
        $this->postJson('/api/analytics/search-logs', ['query' => 'no match'])->assertCreated()->assertJsonPath('data.results_count', 0);
        $this->assertDatabaseCount('search_logs', 1);
    }

    public function test_search_log_rejects_invalid_input(): void
    {
        $this->postJson('/api/analytics/search-logs', ['query' => '   '])->assertUnprocessable()->assertJsonValidationErrors('query');
        $this->postJson('/api/analytics/search-logs', ['query' => 'query', 'category_filter' => 'unknown'])->assertUnprocessable()->assertJsonValidationErrors('category_filter');
        $this->postJson('/api/analytics/search-logs', ['query' => 'query', 'results_count' => -1])->assertUnprocessable()->assertJsonValidationErrors('results_count');
        $this->assertDatabaseCount('search_logs', 0);
    }

    public function test_invalid_product_query_parameters_return_422(): void
    {
        $this->getJson('/api/products?sort_by=random')->assertUnprocessable()->assertJsonValidationErrors('sort_by');
        $this->getJson('/api/products?category=unknown')->assertUnprocessable()->assertJsonValidationErrors('category');
        $this->getJson('/api/products?search='.str_repeat('a', 121))->assertUnprocessable()->assertJsonValidationErrors('search');
    }

    public function test_product_get_requests_do_not_create_search_logs(): void
    {
        $this->product($this->laptop);
        $this->getJson('/api/products?search=laptop')->assertOk();
        $this->assertDatabaseCount('search_logs', 0);
    }

    public function test_search_log_endpoint_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 30; $attempt++) {
            $this->postJson('/api/analytics/search-logs', ['query' => 'rate limit test'])->assertCreated();
        }

        $this->postJson('/api/analytics/search-logs', ['query' => 'rate limit test'])->assertTooManyRequests();
    }

    public function test_v1_search_logs_use_standard_success_envelope(): void
    {
        $this->product($this->laptop, ['name' => 'Searchable v1 laptop']);

        $this->postJson('/api/v1/analytics/search-logs', [
            'query' => 'Searchable', 'category_filter' => 'all', 'results_count' => 999,
        ])->assertCreated()->assertJsonPath('status', 'success')
            ->assertJsonPath('data.results_count', 1);
    }

    private function product(Category $category, array $attributes = []): Product
    {
        static $sku = 0;

        return Product::query()->create(array_merge([
            'category_id' => $category->id,
            'product_code' => null,
            'name' => 'Test fixture product',
            'sku' => 'TEST-'.(++$sku),
            'price' => 1000000,
            'stock' => 2,
            'specifications' => [],
            'features' => [],
            'tags' => [],
            'is_active' => true,
        ], $attributes));
    }
}
