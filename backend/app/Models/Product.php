<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id', 'product_code', 'name', 'brand', 'sku', 'price', 'stock', 'stock_status',
        'tkdn_status', 'image', 'short_desc', 'description', 'specifications',
        'features', 'tags', 'is_active', 'listing_status', 'availability_status',
        'source_product_type', 'specifications_uncertain', 'specifications_missing', 'source_metadata',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'stock' => 'integer',
            'specifications' => 'array',
            'specifications_uncertain' => 'array',
            'specifications_missing' => 'array',
            'source_metadata' => 'array',
            'features' => 'array',
            'tags' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function scopePublic(Builder $query): Builder
    {
        $publicAvailability = config('product_master.public_availability_statuses', ['listed', 'on_request']);

        return $query->where('is_active', true)
            ->where(function (Builder $query) use ($publicAvailability): void {
                // Null preserves legacy products until they receive an explicit reviewed classification.
                $query->whereNull('availability_status')
                    ->orWhereIn('availability_status', $publicAvailability);
            });
    }

    public function scopeMatchingSearch(Builder $query, ?string $term): Builder
    {
        if ($term === null || trim($term) === '') {
            return $query;
        }

        $like = '%'.addcslashes(trim($term), '%_\\').'%';

        return $query->where(function (Builder $query) use ($like): void {
            $query->where('name', 'like', $like)
                ->orWhere('brand', 'like', $like)
                ->orWhere('sku', 'like', $like)
                ->orWhere('short_desc', 'like', $like)
                ->orWhere('description', 'like', $like)
                ->orWhereHas('category', fn (Builder $category) => $category->where('name', 'like', $like))
                ->orWhereJsonContains('tags', trim($like, '%'));
        });
    }
}
