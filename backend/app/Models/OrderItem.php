<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    protected $fillable = [
        'order_id', 'product_id', 'source_item_id', 'source_product_code',
        'historical_product_name', 'product_match_status', 'quantity', 'historical_subtotal',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'historical_subtotal' => 'integer',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
