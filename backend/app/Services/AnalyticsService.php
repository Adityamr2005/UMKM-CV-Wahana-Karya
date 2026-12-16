<?php

namespace App\Services;

use App\Http\Resources\V1\SearchLogResource;
use App\Models\Product;
use App\Models\SearchLog;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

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

        return [
            'stats' => [
                'total_products' => $totalProducts,
                'active_categories' => $activeProducts->count(),
                'total_inquiries_this_month' => null,
                'total_search_queries' => SearchLog::query()->count(),
                'actual_orders_count' => null,
                'simulated_orders_count' => null,
                'conversion_rate' => null,
            ],
            'weekly_trends' => $weeklyTrends,
            'orders' => [],
            'category_distribution' => $categoryDistribution,
            'trending_searches' => $this->trendingSearches($timezone),
            'data_availability' => [
                'catalog' => true,
                'search_logs' => true,
                'orders' => false,
                'inquiries' => false,
                'chatbot_sessions' => false,
                'conversion_rate' => false,
            ],
        ];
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
