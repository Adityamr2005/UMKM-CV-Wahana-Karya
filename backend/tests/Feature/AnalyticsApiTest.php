<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\SearchLog;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AnalyticsApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['analytics.timezone' => 'Asia/Jakarta']);
    }

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();
        parent::tearDown();
    }

    public function test_summary_requires_authenticated_staff_role(): void
    {
        $this->getJson('/api/v1/analytics/summary')->assertUnauthorized()
            ->assertJsonPath('code', 'unauthenticated');

        $user = User::factory()->create();
        $token = $user->createToken('non-staff', ['staff:access']);
        $this->withToken($token->plainTextToken)->getJson('/api/v1/analytics/summary')
            ->assertForbidden()->assertJsonPath('code', 'forbidden');
    }

    public function test_search_log_history_requires_authenticated_staff_role(): void
    {
        $this->getJson('/api/v1/analytics/search-logs')->assertUnauthorized();

        $user = User::factory()->create();
        $token = $user->createToken('non-staff', ['staff:access']);
        $this->withToken($token->plainTextToken)->getJson('/api/v1/analytics/search-logs')
            ->assertForbidden()->assertJsonPath('code', 'forbidden');
    }

    public function test_summary_aggregates_only_active_catalog_and_reports_unavailable_sources(): void
    {
        $laptop = $this->category('laptop', 'Laptop & Notebook');
        $desktop = $this->category('desktop', 'PC Desktop & AIO');
        $networking = $this->category('networking', 'Jaringan & Networking');
        $this->product($laptop, 'Active Laptop A');
        $this->product($laptop, 'Active Laptop B', ['sku' => 'TEST-A2']);
        $this->product($desktop, 'Active Desktop');
        $this->product($networking, 'Inactive Network Product', ['sku' => 'TEST-N1', 'is_active' => false]);
        $this->searchLog('laptop', 'laptop', 1, '2026-12-09 02:00:00');
        $this->searchLog('no matches', 'all', 0, '2026-12-09 03:00:00');

        $response = $this->staffRequest()->getJson('/api/v1/analytics/summary')->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.stats.total_products', 3)
            ->assertJsonPath('data.stats.active_categories', 2)
            ->assertJsonPath('data.stats.total_search_queries', 2)
            ->assertJsonPath('data.stats.total_inquiries_this_month', null)
            ->assertJsonPath('data.stats.actual_orders_count', null)
            ->assertJsonPath('data.stats.simulated_orders_count', null)
            ->assertJsonPath('data.stats.conversion_rate', null)
            ->assertJsonPath('data.orders', [])
            ->assertJsonPath('data.data_availability.catalog', true)
            ->assertJsonPath('data.data_availability.search_logs', true)
            ->assertJsonPath('data.data_availability.orders', false)
            ->assertJsonPath('data.data_availability.inquiries', false)
            ->assertJsonPath('data.data_availability.chatbot_sessions', false)
            ->assertJsonPath('data.data_availability.conversion_rate', false);

        $this->assertEquals(66.67, $response->json('data.category_distribution.0.percentage'));
        $this->assertEquals(33.33, $response->json('data.category_distribution.1.percentage'));
    }

    public function test_empty_summary_returns_zero_collections_without_division_by_zero(): void
    {
        CarbonImmutable::setTestNow('2026-12-10 03:30:00 UTC');

        $summary = $this->staffRequest()->getJson('/api/v1/analytics/summary')->assertOk()
            ->assertJsonPath('data.stats.total_products', 0)
            ->assertJsonPath('data.stats.active_categories', 0)
            ->assertJsonPath('data.stats.total_search_queries', 0)
            ->assertJsonPath('data.category_distribution', [])
            ->assertJsonPath('data.trending_searches', [])
            ->assertJsonPath('data.orders', [])
            ->json('data.weekly_trends');

        $this->assertCount(4, $summary);
        foreach ($summary as $week) {
            $this->assertSame(0, $week['searches']);
            $this->assertNull($week['inquiries']);
            $this->assertNull($week['chatbot_sessions']);
        }
    }

    public function test_weekly_trends_use_monday_business_weeks_and_mark_current_week_incomplete(): void
    {
        CarbonImmutable::setTestNow('2026-12-10 03:30:00 UTC');

        $this->searchLog('previous week tail', 'all', 1, '2026-11-15 16:59:59');
        $this->searchLog('week one start', 'all', 1, '2026-11-15 17:00:00');
        $this->searchLog('week one end', 'all', 1, '2026-11-22 16:59:59');
        $this->searchLog('week two start', 'all', 1, '2026-11-22 17:00:00');
        $this->searchLog('current week start', 'all', 1, '2026-12-06 17:00:00');

        $weeks = $this->staffRequest()->getJson('/api/v1/analytics/summary')->assertOk()
            ->json('data.weekly_trends');

        $this->assertSame('Week 1', $weeks[0]['period']);
        $this->assertSame('2026-11-16 / 2026-11-22', $weeks[0]['date_range']);
        $this->assertSame(2, $weeks[0]['searches']);
        $this->assertTrue($weeks[0]['is_complete']);
        $this->assertSame('Week 2', $weeks[1]['period']);
        $this->assertSame(1, $weeks[1]['searches']);
        $this->assertSame(0, $weeks[2]['searches']);
        $this->assertSame('Week 4', $weeks[3]['period']);
        $this->assertSame(1, $weeks[3]['searches']);
        $this->assertFalse($weeks[3]['is_complete']);
        $this->assertNull($weeks[3]['inquiries']);
        $this->assertNull($weeks[3]['chatbot_sessions']);
    }

    public function test_trending_searches_normalize_group_include_zero_results_and_mask_personal_data(): void
    {
        CarbonImmutable::setTestNow('2026-12-10 03:30:00 UTC');

        $this->searchLog(' Laptop ', 'all', 3, '2026-12-09 03:00:00');
        $this->searchLog('laptop', 'all', 0, '2026-12-09 04:00:00');
        $this->searchLog('contact me Person@example.com', 'all', 0, '2026-12-09 05:00:00');
        $this->searchLog('call 081234567890', 'all', 0, '2026-12-09 06:00:00');
        $this->searchLog('outside window', 'all', 1, '2026-11-10 16:59:59');
        $this->searchLog('   ', 'all', 0, '2026-12-09 07:00:00');

        $trending = $this->staffRequest()->getJson('/api/v1/analytics/summary')->assertOk()
            ->json('data.trending_searches');

        $this->assertSame(['keyword' => 'laptop', 'count' => 2, 'trend' => null], $trending[0]);
        $keywords = array_column($trending, 'keyword');
        $this->assertContains('contact me [email]', $keywords);
        $this->assertContains('call [nomor]', $keywords);
        $this->assertNotContains('contact person@example.com', $keywords);
        $this->assertNotContains('call 081234567890', $keywords);
    }

    public function test_trending_searches_are_bounded_to_configured_top_limit(): void
    {
        config(['analytics.trending_limit' => 2]);
        CarbonImmutable::setTestNow('2026-12-10 03:30:00 UTC');
        foreach (['alpha', 'bravo', 'charlie'] as $keyword) {
            $this->searchLog($keyword, 'all', 0, '2026-12-09 03:00:00');
        }

        $this->staffRequest()->getJson('/api/v1/analytics/summary')->assertOk()
            ->assertJsonCount(2, 'data.trending_searches')
            ->assertJsonPath('data.trending_searches.0.keyword', 'alpha');
    }

    public function test_staff_search_log_history_paginates_filters_and_masks_queries(): void
    {
        $this->searchLog('Laptop contact Person@example.com', 'laptop', 2, '2026-12-08 18:00:00');
        $this->searchLog('laptop other', 'laptop', 0, '2026-12-09 03:00:00');
        $this->searchLog('desktop', 'desktop', 1, '2026-12-09 05:00:00');

        $response = $this->staffRequest()->getJson(
            '/api/v1/analytics/search-logs?search=LAPTOP&category=laptop&date_from=2026-12-09&date_to=2026-12-09&per_page=1&page=1'
        )->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.0.query', 'laptop other')
            ->assertJsonPath('data.0.category_filter', 'laptop')
            ->assertJsonPath('data.0.results_count', 0)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonMissingPath('data.0.ip_address');

        $history = $this->staffRequest()->getJson('/api/v1/analytics/search-logs?per_page=100')
            ->assertOk()->json('data');
        $this->assertStringContainsString('[email]', $history[2]['query']);
        $this->assertStringNotContainsString('person@example.com', $history[2]['query']);

        $response->assertJsonStructure(['data' => [['id', 'query', 'category_filter', 'results_count', 'created_at']]]);
    }

    public function test_search_history_uses_wib_midnight_and_an_exclusive_end_boundary(): void
    {
        $this->searchLog('before WIB midnight', 'all', 0, '2026-12-08 16:59:59');
        $this->searchLog('at WIB midnight', 'all', 0, '2026-12-08 17:00:00');
        $this->searchLog('before next midnight', 'all', 0, '2026-12-09 16:59:59');
        $this->searchLog('at next midnight', 'all', 0, '2026-12-09 17:00:00');

        $queries = $this->staffRequest()->getJson(
            '/api/v1/analytics/search-logs?date_from=2026-12-09&date_to=2026-12-09'
        )->assertOk()->json('data');

        $this->assertSame(['before next midnight', 'at WIB midnight'], array_column($queries, 'query'));
    }

    public function test_staff_search_history_masks_sixteen_digit_identity_numbers(): void
    {
        $this->searchLog('find ID 3201011234567890', 'all', 0, '2026-12-09 03:00:00');

        $this->staffRequest()->getJson('/api/v1/analytics/search-logs')->assertOk()
            ->assertJsonPath('data.0.query', 'find ID [identitas]');
    }

    public function test_search_log_history_returns_standard_validation_errors(): void
    {
        $this->staffRequest()->getJson('/api/v1/analytics/search-logs?category=unknown')
            ->assertUnprocessable()->assertJsonPath('code', 'validation_error')
            ->assertJsonValidationErrors('category');
        $this->staffRequest()->getJson('/api/v1/analytics/search-logs?date_from=2026-12-11&date_to=2026-12-10')
            ->assertUnprocessable()->assertJsonValidationErrors('date_to');
        $this->staffRequest()->getJson('/api/v1/analytics/search-logs?date_from=10-12-2026')
            ->assertUnprocessable()->assertJsonValidationErrors('date_from');
        $this->staffRequest()->getJson('/api/v1/analytics/search-logs?per_page=101')
            ->assertUnprocessable()->assertJsonValidationErrors('per_page');
    }

    public function test_search_log_creation_remains_public_and_rate_limited(): void
    {
        $this->postJson('/api/v1/analytics/search-logs', [
            'query' => 'public search', 'category_filter' => 'all', 'results_count' => 500,
        ])->assertCreated()->assertJsonPath('status', 'success')
            ->assertJsonPath('data.results_count', 0);

        $this->assertDatabaseCount('search_logs', 1);
    }

    private function staffRequest(): static
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $token = $staff->createToken('analytics-test-staff', ['staff:access']);

        return $this->withToken($token->plainTextToken);
    }

    private function category(string $slug, string $name): Category
    {
        return Category::query()->create(['slug' => $slug, 'name' => $name]);
    }

    private function product(Category $category, string $name, array $attributes = []): Product
    {
        static $sku = 0;

        return Product::query()->create(array_merge([
            'category_id' => $category->id,
            'name' => $name,
            'sku' => 'ANALYTICS-'.(++$sku),
            'price' => 1000000,
            'stock' => 1,
            'specifications' => [],
            'features' => [],
            'tags' => [],
            'is_active' => true,
        ], $attributes));
    }

    private function searchLog(string $query, string $category, int $resultsCount, string $createdAt): SearchLog
    {
        $timestamp = CarbonImmutable::parse($createdAt, 'UTC');

        $log = SearchLog::query()->create([
            'query' => $query,
            'category_filter' => $category,
            'results_count' => $resultsCount,
        ]);

        $log->forceFill(['created_at' => $timestamp, 'updated_at' => $timestamp])->save();

        return $log;
    }
}
