<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SearchLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'query' => $this->presentQuery($this->query),
            'category_filter' => $this->category_filter,
            'results_count' => $this->results_count,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }

    private function presentQuery(string $query): string
    {
        $query = preg_replace('/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u', '[email]', $query) ?? $query;
        $query = preg_replace('/(?<!\d)\d{16}(?!\d)/u', '[identitas]', $query) ?? $query;

        return preg_replace('/(?<!\w)(?:\+?62|0)\d[\d\s().-]{7,}\d(?!\w)/u', '[nomor]', $query) ?? $query;
    }
}
