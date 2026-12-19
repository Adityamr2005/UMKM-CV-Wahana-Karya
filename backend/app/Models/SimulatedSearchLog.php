<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class SimulatedSearchLog extends Model
{
    protected $fillable = [
        'source_dataset_id', 'source_search_id', 'source_label', 'query', 'category_filter',
        'sort_by', 'device', 'results_count', 'matched_product_codes', 'converted_to_inquiry',
        'source_timestamp_original', 'source_timezone', 'timestamp_utc', 'import_provenance',
    ];

    protected function casts(): array
    {
        return [
            'results_count' => 'integer',
            'matched_product_codes' => 'array',
            'converted_to_inquiry' => 'boolean',
            'timestamp_utc' => 'immutable_datetime',
            'import_provenance' => 'array',
        ];
    }

    public function scopeForDataset(Builder $query, string $datasetId): Builder
    {
        return $query->where('source_dataset_id', $datasetId);
    }
}
