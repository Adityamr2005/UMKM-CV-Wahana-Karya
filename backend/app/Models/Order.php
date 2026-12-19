<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'source_dataset_id', 'source_order_id', 'source_type', 'source_label',
        'order_timestamp_original', 'source_timezone', 'order_timestamp_utc',
        'estimated_arrival_utc', 'shipment_start_date', 'requested_arrival_date',
        'procurement_method', 'order_status', 'payment_status', 'shipping_status',
        'subtotal_amount', 'shipping_amount', 'tax_amount', 'tax_rate', 'total_amount',
        'import_provenance',
    ];

    protected function casts(): array
    {
        return [
            'order_timestamp_utc' => 'immutable_datetime',
            'estimated_arrival_utc' => 'immutable_datetime',
            'shipment_start_date' => 'immutable_date',
            'requested_arrival_date' => 'immutable_date',
            'subtotal_amount' => 'integer',
            'shipping_amount' => 'integer',
            'tax_amount' => 'integer',
            'tax_rate' => 'decimal:4',
            'total_amount' => 'integer',
            'import_provenance' => 'array',
        ];
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function scopeActual(Builder $query): Builder
    {
        return $query->where('source_type', 'actual');
    }

    public function scopeSimulated(Builder $query): Builder
    {
        return $query->where('source_type', 'simulated');
    }
}
