<?php

namespace App\Http\Resources\V1;

use App\Services\PublicProductContent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'product_code' => $this->product_code,
            'listing_status' => $this->listing_status,
            'availability_status' => $this->availability_status,
            'requires_confirmation' => $this->requiresConfirmation(),
            'name' => app(PublicProductContent::class)->name($this->resource),
            'category' => $this->category->slug,
            'category_name' => $this->category->name,
            'brand' => $this->brand,
            'sku' => $this->sku,
            'price' => $this->price,
            'price_formatted' => $this->price === null ? null : 'Rp '.number_format($this->price, 0, ',', '.'),
            'stock' => $this->stock,
            'stock_status' => $this->stock_status,
            'tkdn_status' => $this->tkdn_status,
            'image' => $this->image,
            'short_desc' => $this->short_desc,
            'description' => $this->description,
            'specifications' => app(PublicProductContent::class)->specifications($this->resource),
            'features' => $this->features ?? [],
            'tags' => $this->tags ?? [],
        ];
    }

    private function requiresConfirmation(): bool
    {
        $metadataRequiresStatusCheck = is_array($this->source_metadata)
            && ($this->source_metadata['needs_status_check'] ?? false) === true;

        return $this->availability_status === 'on_request'
            || ! empty($this->specifications_uncertain)
            || $metadataRequiresStatusCheck;
    }
}
