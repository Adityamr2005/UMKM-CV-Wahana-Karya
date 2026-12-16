<?php

namespace App\Http\Resources;

use App\Services\PublicProductContent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'productCode' => $this->product_code,
            'listingStatus' => $this->listing_status,
            'availabilityStatus' => $this->availability_status,
            'requiresConfirmation' => $this->requiresConfirmation(),
            'name' => app(PublicProductContent::class)->name($this->resource),
            'category' => $this->category->slug,
            'categoryName' => $this->category->name,
            'brand' => $this->brand,
            'sku' => $this->sku,
            'price' => $this->price,
            'priceFormatted' => $this->price === null ? null : 'Rp '.number_format($this->price, 0, ',', '.'),
            'stock' => $this->stock,
            'stockStatus' => $this->stock_status,
            'tkdnStatus' => $this->tkdn_status,
            'image' => $this->image,
            'shortDesc' => $this->short_desc,
            'description' => $this->description,
            'specifications' => app(PublicProductContent::class)->specifications($this->resource),
            'features' => $this->features ?? [],
            'tags' => $this->tags ?? [],
        ];
    }

    private function requiresConfirmation(): bool
    {
        return $this->availability_status === 'on_request'
            || ! empty($this->specifications_uncertain)
            || (is_array($this->source_metadata) && ($this->source_metadata['needs_status_check'] ?? false) === true);
    }
}
