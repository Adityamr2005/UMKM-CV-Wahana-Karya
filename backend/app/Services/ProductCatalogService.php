<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class ProductCatalogService
{
    public function search(array $filters): Collection
    {
        $products = $this->matchingQuery($filters['search'] ?? null, $filters['category'] ?? 'all');

        match ($filters['sort_by'] ?? 'default') {
            'price_asc' => $products->orderByRaw('price IS NULL')->orderBy('price')->orderBy('id'),
            'price_desc' => $products->orderByRaw('price IS NULL')->orderByDesc('price')->orderBy('id'),
            'name_asc' => $products->orderBy('name')->orderBy('id'),
            default => $products->orderBy('id'),
        };

        return $products->get();
    }

    public function findPublicById(int $id): Product
    {
        return Product::query()->public()->with('category')->findOrFail($id);
    }

    public function findPublicByCode(string $code): ?Product
    {
        return Product::query()->public()->with('category')
            ->where('product_code', $code)
            ->first();
    }

    public function countMatches(string $search, string $category = 'all'): int
    {
        return $this->matchingQuery($search, $category)->count();
    }

    private function matchingQuery(?string $search, string $category): Builder
    {
        return Product::query()->public()->with('category')
            ->matchingSearch($search)
            ->when($category !== 'all', function (Builder $query) use ($category): void {
                $query->whereHas('category', fn (Builder $categories) => $categories->where('slug', $category));
            });
    }
}
