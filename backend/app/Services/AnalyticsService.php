<?php

namespace App\Services;

use App\Http\Resources\V1\SearchLogResource;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\SearchLog;
use App\Models\SimulatedSearchLog;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AnalyticsService
{
    public function summary(): array
    {
        $timezone = config('analytics.timezone', 'Asia/Jakarta');
        $activeProducts = Product::query()->public()
            ->select('category_id', DB::raw('COUNT(*) AS product_count'))
            ->with('category:id,name,slug')
            ->groupBy('category_id')
            ->orderBy('category_id')
            ->get();

        $totalProducts = (int) $activeProducts->sum('product_count');
        $categoryDistribution = $activeProducts->map(function (Product $product) use ($totalProducts): array {
            $count = (int) $product->product_count;

            return [
                'category' => $product->category->slug,
                'name' => $product->category->name,
                'count' => $count,
                'percentage' => $totalProducts === 0 ? 0 : round(($count / $totalProducts) * 100, 2),
            ];
        })->values()->all();

        $weeklyTrends = $this->weeklySearchTrends($timezone);
        $actualOrderCount = Schema::hasTable('orders') ? Order::query()->where('source_type', 'actual')->count() : 0;
        $simulatedOrderCount = Schema::hasTable('orders') ? Order::query()->where('source_type', 'simulated')->count() : 0;
        $simulatedSearchCount = Schema::hasTable('simulated_search_logs') ? SimulatedSearchLog::query()->count() : 0;

        return [
            'stats' => [
                'total_products' => $totalProducts,
                'active_categories' => $activeProducts->count(),
                'total_inquiries_this_month' => null,
                'total_search_queries' => SearchLog::query()->count(),
                'actual_orders_count' => $actualOrderCount ?: null,
                'simulated_orders_count' => $simulatedOrderCount ?: null,
                'conversion_rate' => null,
            ],
            'weekly_trends' => $weeklyTrends,
            'orders' => [],
            'category_distribution' => $categoryDistribution,
            'trending_searches' => $this->trendingSearches($timezone),
            'data_availability' => [
                'catalog' => true,
                'search_logs' => true,
                'orders' => ($actualOrderCount + $simulatedOrderCount) > 0,
                'actual_orders' => $actualOrderCount > 0,
                'simulated_orders' => $simulatedOrderCount > 0,
                'simulated_search_logs' => $simulatedSearchCount > 0,
                'inquiries' => false,
                'chatbot_sessions' => false,
                'conversion_rate' => false,
            ],
            'catalog_analytics' => $this->catalogAnalytics(),
            'transaction_analytics' => [
                'actual' => $this->transactionAnalytics('actual', $timezone),
                'simulated' => $this->transactionAnalytics('simulated', $timezone),
            ],
            'search_analytics' => [
                'actual' => $this->searchAnalytics(SearchLog::query()->get(['query', 'category_filter', 'results_count'])),
                'simulated' => Schema::hasTable('simulated_search_logs')
                    ? $this->searchAnalytics(SimulatedSearchLog::query()->get(['query', 'category_filter', 'results_count']))
                    : $this->searchAnalytics(collect()),
            ],
        ];
    }

    private function catalogAnalytics(): array
    {
        $products = Product::query();
        $stored = (clone $products)->count();
        $public = (clone $products)->public();
        $stock = (clone $public)->whereNotNull('stock')->sum('stock');

        return [
            'total_stored_products' => $stored,
            'total_public_products' => (clone $public)->count(),
            'total_listed_products' => (clone $products)->where('availability_status', 'listed')->count(),
            'recorded_stock' => ['known_units' => (int) $stock, 'unknown_stock_products' => (clone $public)->whereNull('stock')->count()],
            'average_public_price' => (clone $public)->whereNotNull('price')->avg('price'),
            'brand_distribution' => (clone $public)->selectRaw("COALESCE(NULLIF(TRIM(brand), ''), 'unknown') AS brand, COUNT(*) AS count")->groupBy('brand')->orderByDesc('count')->orderBy('brand')->get()->toArray(),
            'category_distribution' => Product::query()->public()->join('categories', 'products.category_id', '=', 'categories.id')->selectRaw('categories.slug AS category, categories.name, COUNT(products.id) AS count')->groupBy('categories.slug', 'categories.name')->orderBy('categories.slug')->get()->toArray(),
            'availability_distribution' => (clone $products)->selectRaw("COALESCE(availability_status, 'unclassified') AS availability_status, COUNT(*) AS count")->groupBy('availability_status')->orderBy('availability_status')->get()->toArray(),
        ];
    }

    private function transactionAnalytics(string $type, string $timezone): array
    {
        if (! Schema::hasTable('orders')) {
            return $this->emptyTransactionAnalytics();
        }
        $orders = Order::query()->where('source_type', $type);
        $count = (clone $orders)->count();
        $totals = (clone $orders)->selectRaw('COALESCE(SUM(total_amount),0) AS amount, COALESCE(SUM(subtotal_amount),0) AS subtotal')->first();
        $qty = Schema::hasTable('order_items') ? OrderItem::query()->whereHas('order', fn ($q) => $q->where('source_type', $type))->sum('quantity') : 0;
        $monthlyRows = (clone $orders)->get(['order_timestamp_utc', 'total_amount'])->groupBy(fn ($o) => $o->order_timestamp_utc->setTimezone($timezone)->format('Y-m'))->map(fn ($rows, $month) => ['month' => $month, 'orders' => $rows->count(), 'order_value' => $rows->sum('total_amount')])->values()->all();

        return ['order_count' => $count, 'ordered_quantity' => (int) $qty, 'order_value' => (int) $totals->amount, 'average_order_value' => $count ? round($totals->amount / $count, 2) : null, 'monthly_trends' => $monthlyRows, 'procurement_method_distribution' => (clone $orders)->selectRaw("COALESCE(procurement_method,'unknown') AS label, COUNT(*) AS count")->groupBy('procurement_method')->orderBy('procurement_method')->get()->toArray(), 'order_status_distribution' => (clone $orders)->selectRaw("COALESCE(order_status,'unknown') AS label, COUNT(*) AS count")->groupBy('order_status')->orderBy('order_status')->get()->toArray(), 'top_confirmed_products' => $this->topOrderedProducts($type), 'unconfirmed_product_references' => $this->unconfirmedProducts($type)];
    }

    private function emptyTransactionAnalytics(): array
    {
        return ['order_count' => 0, 'ordered_quantity' => 0, 'order_value' => 0, 'average_order_value' => null, 'monthly_trends' => [], 'procurement_method_distribution' => [], 'order_status_distribution' => [], 'top_confirmed_products' => [], 'unconfirmed_product_references' => []];
    }

    private function topOrderedProducts(string $type): array
    {
        return OrderItem::query()->where('product_match_status', 'matched')->whereNotNull('product_id')->whereHas('order', fn ($q) => $q->where('source_type', $type))->selectRaw('product_id, source_product_code, historical_product_name, SUM(quantity) AS quantity, SUM(historical_subtotal) AS subtotal')->groupBy('product_id', 'source_product_code', 'historical_product_name')->orderByDesc('quantity')->orderBy('source_product_code')->limit(10)->get()->toArray();
    }

    private function unconfirmedProducts(string $type): array
    {
        return OrderItem::query()->whereIn('product_match_status', ['tentative', 'unmatched', 'unverified'])->whereHas('order', fn ($q) => $q->where('source_type', $type))->selectRaw('source_product_code, historical_product_name, product_match_status, SUM(quantity) AS quantity')->groupBy('source_product_code', 'historical_product_name', 'product_match_status')->orderBy('source_product_code')->get()->toArray();
    }

    private function searchAnalytics($rows): array
    {
        $total = $rows->count();
        $success = $rows->where('results_count', '>', 0)->count();
        $zero = $rows->where('results_count', 0)->count();
        $popular = $rows->filter(fn ($r) => trim((string) $r->query) !== '')->groupBy(fn ($r) => mb_strtolower(trim($r->query)))->map(fn ($group, $query) => ['keyword' => $query, 'count' => $group->count()])->sortBy(fn ($r) => sprintf('%08d-%s', 99999999 - $r['count'], $r['keyword']))->take(10)->values()->all();
        $categories = $rows->groupBy('category_filter')->map(fn ($g, $category) => ['category' => $category, 'count' => $g->count()])->values()->all();

        return ['total_searches' => $total, 'successful_searches' => $success, 'zero_result_searches' => $zero, 'search_success_rate' => $total ? round(100 * $success / $total, 2) : null, 'zero_result_rate' => $total ? round(100 * $zero / $total, 2) : null, 'popular_keywords' => $popular, 'category_distribution' => $categories];
    }

    public function searchLogs(array $filters): LengthAwarePaginator
    {
        $timezone = config('analytics.timezone', 'Asia/Jakarta');
        $query = SearchLog::query();

        if (! empty($filters['search'])) {
            $query->whereRaw('LOWER(query) LIKE ?', ['%'.$filters['search'].'%']);
        }

        if (! empty($filters['category']) && $filters['category'] !== 'all') {
            $query->where('category_filter', $filters['category']);
        }

        if (! empty($filters['date_from'])) {
            $query->where('created_at', '>=', $this->localDateStartUtc($filters['date_from'], $timezone));
        }

        if (! empty($filters['date_to'])) {
            $endExclusive = CarbonImmutable::createFromFormat('!Y-m-d', $filters['date_to'], $timezone)
                ->addDay()
                ->utc();
            $query->where('created_at', '<', $endExclusive);
        }

        $perPage = (int) ($filters['per_page'] ?? 20);

        return $query->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage, ['id', 'query', 'category_filter', 'results_count', 'created_at'], 'page', (int) ($filters['page'] ?? 1));
    }

    public function serializeSearchLogs(LengthAwarePaginator $logs): array
    {
        return SearchLogResource::collection($logs->getCollection())->resolve();
    }

    private function weeklySearchTrends(string $timezone): array
    {
        $now = CarbonImmutable::now($timezone);
        $currentWeekStart = $now->startOfWeek(CarbonInterface::MONDAY);
        $periodCount = (int) config('analytics.weekly_periods', 4);
        $firstWeekStart = $currentWeekStart->subWeeks(max(0, $periodCount - 1));
        $weekStarts = [];

        for ($index = 0; $index < $periodCount; $index++) {
            $weekStarts[] = $firstWeekStart->addWeeks($index);
        }

        $startUtc = $firstWeekStart->utc();
        $endUtc = $currentWeekStart->addWeek()->utc();
        $driver = DB::connection()->getDriverName();
        $hourExpression = match ($driver) {
            'mysql' => "DATE_FORMAT(created_at, '%Y-%m-%d %H:00:00')",
            'sqlite' => "strftime('%Y-%m-%d %H:00:00', created_at)",
            default => 'created_at',
        };

        $buckets = SearchLog::query()
            ->where('created_at', '>=', $startUtc)
            ->where('created_at', '<', $endUtc)
            ->selectRaw($hourExpression.' AS hour_bucket, COUNT(*) AS search_count')
            ->groupBy('hour_bucket')
            ->orderBy('hour_bucket')
            ->get();

        $countsByWeek = [];
        foreach ($buckets as $bucket) {
            $bucketTime = CarbonImmutable::parse($bucket->hour_bucket, 'UTC')->setTimezone($timezone);
            $weekKey = $bucketTime->startOfWeek(CarbonInterface::MONDAY)->toDateString();
            $countsByWeek[$weekKey] = ($countsByWeek[$weekKey] ?? 0) + (int) $bucket->search_count;
        }

        return array_map(function (CarbonImmutable $weekStart, int $index) use ($currentWeekStart, $countsByWeek): array {
            $isComplete = $weekStart->lt($currentWeekStart);

            return [
                'period' => 'Week '.($index + 1),
                'date_range' => $weekStart->toDateString().' / '.$weekStart->endOfWeek(CarbonInterface::SUNDAY)->toDateString(),
                'searches' => $countsByWeek[$weekStart->toDateString()] ?? 0,
                'inquiries' => null,
                'chatbot_sessions' => null,
                'is_complete' => $isComplete,
            ];
        }, $weekStarts, array_keys($weekStarts));
    }

    private function trendingSearches(string $timezone): array
    {
        $today = CarbonImmutable::now($timezone)->startOfDay();
        $startUtc = $today->subDays((int) config('analytics.trending_days', 30) - 1)->utc();
        $endUtc = $today->addDay()->utc();

        $rows = SearchLog::query()
            ->where('created_at', '>=', $startUtc)
            ->where('created_at', '<', $endUtc)
            ->whereRaw("TRIM(query) <> ''")
            ->selectRaw('LOWER(TRIM(query)) AS normalized_keyword, COUNT(*) AS search_count')
            ->groupBy('normalized_keyword')
            ->orderByDesc('search_count')
            ->orderBy('normalized_keyword')
            ->get();

        $maskedCounts = [];
        foreach ($rows as $row) {
            $keyword = $this->maskSensitiveQuery((string) $row->normalized_keyword);
            $maskedCounts[$keyword] = ($maskedCounts[$keyword] ?? 0) + (int) $row->search_count;
        }

        uksort($maskedCounts, function (string $left, string $right) use ($maskedCounts): int {
            return ($maskedCounts[$right] <=> $maskedCounts[$left]) ?: strcmp($left, $right);
        });

        $limit = max(1, (int) config('analytics.trending_limit', 10));

        return array_map(fn (string $keyword, int $count): array => [
            'keyword' => $keyword,
            'count' => $count,
            'trend' => null,
        ], array_slice(array_keys($maskedCounts), 0, $limit), array_slice(array_values($maskedCounts), 0, $limit));
    }

    private function localDateStartUtc(string $date, string $timezone): CarbonImmutable
    {
        return CarbonImmutable::createFromFormat('!Y-m-d', $date, $timezone)->utc();
    }

    private function maskSensitiveQuery(string $query): string
    {
        $query = preg_replace('/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u', '[email]', $query) ?? $query;
        $query = preg_replace('/(?<!\d)\d{16}(?!\d)/u', '[identitas]', $query) ?? $query;

        return preg_replace('/(?<!\w)(?:\+?62|0)\d[\d\s().-]{7,}\d(?!\w)/u', '[nomor]', $query) ?? $query;
    }
}
