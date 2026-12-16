<?php

namespace App\Services;

use App\Exceptions\CatalogIqAiException;
use GuzzleHttp\Exception\ConnectException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class CatalogIqAiClient
{
    public function __construct(private readonly ProductCatalogService $catalog) {}

    /** @return array{reply: string, product_id: ?string} */
    public function ask(string $text): array
    {
        $baseUrl = rtrim((string) config('services.catalog_iq_ai.url'), '/');
        $apiKey = trim((string) config('services.catalog_iq_ai.key'));
        $scheme = parse_url($baseUrl, PHP_URL_SCHEME);

        if ($baseUrl === ''
            || $apiKey === ''
            || filter_var($baseUrl, FILTER_VALIDATE_URL) === false
            || ! in_array($scheme, ['http', 'https'], true)) {
            throw CatalogIqAiException::unavailable();
        }

        try {
            $response = Http::acceptJson()
                ->asJson()
                ->withHeader('X-API-Key', $apiKey)
                ->connectTimeout(max(1, (int) config('services.catalog_iq_ai.connect_timeout', 5)))
                ->timeout(max(1, (int) config('services.catalog_iq_ai.timeout', 90)))
                ->post($baseUrl.'/chat', [
                    'query' => $text,
                    'intent' => null,
                    'top_k' => 3,
                ]);
        } catch (ConnectionException $exception) {
            if ($this->isTimeout($exception)) {
                throw CatalogIqAiException::timeout();
            }

            throw CatalogIqAiException::unavailable();
        }

        if (! $response->successful()) {
            if ($response->status() === 504) {
                throw CatalogIqAiException::timeout();
            }

            throw CatalogIqAiException::unavailable();
        }

        $payload = $response->json();

        if (! is_array($payload)
            || ! is_string($payload['answer'] ?? null)
            || trim($payload['answer']) === ''
            || ! is_array($payload['retrieved_products'] ?? null)
            || ! is_bool($payload['guardrail_blocked'] ?? null)
            || ! is_bool($payload['escalate_to_pic'] ?? null)) {
            throw CatalogIqAiException::unavailable();
        }

        $productId = null;

        if ($payload['retrieved_products'] !== []) {
            $first = $payload['retrieved_products'][0] ?? null;

            if (! is_array($first) || ! is_string($first['product_id'] ?? null) || trim($first['product_id']) === '') {
                throw CatalogIqAiException::unavailable();
            }

            // Jangan menampilkan tautan produk bila FastAPI menyatakan respons diblokir guardrail.
            if (! $payload['guardrail_blocked']
                && ! $payload['escalate_to_pic']
                && ($payload['intent'] ?? null) !== 'human_consultation') {
                $candidate = trim($first['product_id']);
                $productId = $this->catalog->findPublicByCode($candidate)?->product_code;
            }
        }

        return [
            'reply' => trim($payload['answer']),
            'product_id' => $productId,
        ];
    }

    private function isTimeout(ConnectionException $exception): bool
    {
        $previous = $exception->getPrevious();

        if ($previous instanceof ConnectException
            && method_exists($previous, 'getHandlerContext')
            && ($previous->getHandlerContext()['errno'] ?? null) === CURLE_OPERATION_TIMEDOUT) {
            return true;
        }

        return preg_match('/\b(?:timed out|timeout)\b/i', $exception->getMessage()) === 1;
    }
}
