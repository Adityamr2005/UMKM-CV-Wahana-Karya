<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ChatbotApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests();
        config([
            'services.catalog_iq_ai.url' => 'http://127.0.0.1:8001',
            'services.catalog_iq_ai.key' => 'test-only-secret',
            'services.catalog_iq_ai.timeout' => 90,
            'services.catalog_iq_ai.connect_timeout' => 5,
            'services.catalog_iq_ai.rate_limit' => 10,
        ]);
        $category = Category::query()->create(['name' => 'Laptop & Notebook', 'slug' => 'laptop']);
        Product::query()->create([
            'category_id' => $category->id,
            'product_code' => 'WK-010',
            'name' => 'Public fixture product',
            'availability_status' => 'listed',
            'is_active' => true,
        ]);
    }

    public function test_success_maps_request_and_response_without_forwarding_session_id(): void
    {
        Http::fake(['http://127.0.0.1:8001/chat' => Http::response($this->validPayload(), 200)]);

        $response = $this->postJson('/api/v1/chatbot/ask', [
            'text' => '  Saya mencari laptop untuk kantor  ',
            'session_id' => 'session-123',
        ])->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.reply', 'Jawaban berdasarkan katalog produk.')
            ->assertJsonPath('data.product_id', 'WK-010')
            ->assertJsonMissingPath('data.session_id');

        $response->assertDontSee('test-only-secret');

        Http::assertSent(function (Request $request): bool {
            return $request->url() === 'http://127.0.0.1:8001/chat'
                && $request->method() === 'POST'
                && $request->hasHeader('X-API-Key', 'test-only-secret')
                && $request->hasHeader('Accept', 'application/json')
                && $request->hasHeader('Content-Type', 'application/json')
                && $request->data() === [
                    'query' => 'Saya mencari laptop untuk kantor',
                    'intent' => null,
                    'top_k' => 3,
                ];
        });
    }

    public function test_empty_retrieval_returns_null_product_id(): void
    {
        Http::fake(['*' => Http::response($this->validPayload(['retrieved_products' => []]), 200)]);

        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Saya perlu komputer'])
            ->assertOk()->assertJsonPath('data.product_id', null);
    }

    public function test_invalid_questions_and_session_ids_return_standard_422_errors(): void
    {
        foreach (['', '   '] as $text) {
            $this->postJson('/api/v1/chatbot/ask', ['text' => $text])->assertUnprocessable()
                ->assertJsonPath('status', 'error')
                ->assertJsonPath('code', 'validation_error')
                ->assertJsonPath('errors.text.0', 'Pertanyaan tidak boleh kosong.');
        }

        $this->postJson('/api/v1/chatbot/ask', ['text' => str_repeat('a', 2001)])
            ->assertUnprocessable()->assertJsonValidationErrors('text');
        $this->postJson('/api/v1/chatbot/ask', ['text' => 'valid', 'session_id' => str_repeat('s', 129)])
            ->assertUnprocessable()->assertJsonValidationErrors('session_id');
        $this->postJson('/api/v1/chatbot/ask', ['text' => 'valid', 'session_id' => ['not', 'a', 'string']])
            ->assertUnprocessable()->assertJsonValidationErrors('session_id');
    }

    public function test_missing_upstream_configuration_returns_safe_502(): void
    {
        config(['services.catalog_iq_ai.url' => null, 'services.catalog_iq_ai.key' => null]);

        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Halo'])
            ->assertStatus(502)
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('code', 'ai_service_unavailable')
            ->assertJsonMissingPath('errors');

        Http::assertNothingSent();
    }

    public function test_upstream_http_errors_are_normalized_and_hidden(): void
    {
        Http::fake(['*' => Http::sequence()
            ->push(['detail' => 'secret upstream error'], 401)
            ->push(['detail' => 'secret upstream error'], 422)
            ->push(['detail' => 'secret upstream error'], 502)
            ->push(['detail' => 'secret upstream error'], 503)]);

        foreach ([401, 422, 502, 503] as $status) {
            $response = $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan valid'])
                ->assertStatus(502)
                ->assertJsonPath('code', 'ai_service_unavailable');
            $response->assertDontSee('secret upstream error');
        }

        Http::assertSentCount(4);
    }

    public function test_upstream_gateway_timeout_maps_to_confirmed_timeout(): void
    {
        Http::fake(['*' => Http::response(['detail' => 'private upstream detail'], 504)]);

        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan valid'])
            ->assertStatus(504)->assertJsonPath('code', 'ai_service_timeout')
            ->assertDontSee('private upstream detail');
    }

    public function test_connection_failure_returns_502_without_leaking_exception(): void
    {
        Http::fake(fn () => throw new ConnectionException('Connection refused: private host details'));

        $response = $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan valid'])
            ->assertStatus(502)->assertJsonPath('code', 'ai_service_unavailable');

        $response->assertDontSee('private host details');
    }

    public function test_confirmed_timeout_returns_504(): void
    {
        Http::fake(fn () => throw new ConnectionException('cURL error 28: Operation timed out after 90000 milliseconds'));

        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan valid'])
            ->assertStatus(504)
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('code', 'ai_service_timeout');
    }

    public function test_malformed_upstream_payloads_and_blank_answers_return_502(): void
    {
        Http::fake(['*' => Http::sequence()
            ->push('not-json', 200, ['Content-Type' => 'application/json'])
            ->push(['retrieved_products' => []], 200)
            ->push($this->validPayload(['answer' => '   ']), 200)
            ->push($this->validPayload(['retrieved_products' => [['score' => 0.9]]]), 200)]);

        for ($attempt = 0; $attempt < 4; $attempt++) {
            $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan valid'])
                ->assertStatus(502)->assertJsonPath('code', 'ai_service_unavailable');
        }
    }

    public function test_guardrail_block_suppresses_product_id_but_preserves_upstream_answer(): void
    {
        Http::fake(['*' => Http::response($this->validPayload(['guardrail_blocked' => true]), 200)]);

        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Permintaan di luar cakupan'])
            ->assertOk()
            ->assertJsonPath('data.reply', 'Jawaban berdasarkan katalog produk.')
            ->assertJsonPath('data.product_id', null)
            ->assertJsonMissingPath('data.guardrail_reason');
    }

    public function test_escalation_response_keeps_the_agreed_frontend_shape(): void
    {
        Http::fake(['*' => Http::response($this->validPayload([
            'answer' => 'Silakan hubungi PIC untuk bantuan lebih lanjut.',
            'retrieved_products' => [],
            'escalate_to_pic' => true,
        ]), 200)]);

        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Saya perlu bantuan PIC'])
            ->assertOk()
            ->assertJsonPath('data.reply', 'Silakan hubungi PIC untuk bantuan lebih lanjut.')
            ->assertJsonPath('data.product_id', null)
            ->assertJsonMissingPath('data.escalate_to_pic');
    }

    public function test_explicit_human_consultation_intent_suppresses_an_unrelated_retrieved_product(): void
    {
        Http::fake(['*' => Http::response($this->validPayload([
            'intent' => 'human_consultation',
            'escalate_to_pic' => false,
            'retrieved_products' => [['product_id' => 'WK-010']],
            'answer' => 'Silakan hubungi PIC untuk konsultasi langsung.',
        ]), 200)]);

        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Saya ingin konsultasi langsung dengan PIC'])
            ->assertOk()
            ->assertJsonPath('data.reply', 'Silakan hubungi PIC untuk konsultasi langsung.')
            ->assertJsonPath('data.product_id', null);
    }

    public function test_escalation_and_unavailable_or_hidden_products_never_return_catalog_links(): void
    {
        Product::query()->create([
            'category_id' => Category::query()->where('slug', 'laptop')->value('id'),
            'product_code' => 'WK-005',
            'name' => 'Hidden fixture product',
            'availability_status' => 'discontinued',
            'is_active' => true,
        ]);
        Http::fake(['*' => Http::sequence()
            ->push($this->validPayload(['escalate_to_pic' => true]), 200)
            ->push($this->validPayload(['retrieved_products' => [['product_id' => 'WK-999']]]), 200)
            ->push($this->validPayload(['retrieved_products' => [['product_id' => 'WK-005']]]), 200)]);

        foreach (range(1, 3) as $_) {
            $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan valid'])
                ->assertOk()->assertJsonPath('data.product_id', null);
        }
    }

    public function test_chatbot_rate_limit_is_configurable(): void
    {
        config(['services.catalog_iq_ai.rate_limit' => 2]);
        Http::fake(['*' => Http::response($this->validPayload(), 200)]);

        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan satu'])->assertOk();
        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan dua'])->assertOk();
        $this->postJson('/api/v1/chatbot/ask', ['text' => 'Pertanyaan tiga'])
            ->assertTooManyRequests()
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('code', 'rate_limit_exceeded');

        Http::assertSentCount(2);
    }

    private function validPayload(array $overrides = []): array
    {
        return array_replace([
            'query' => 'Saya mencari laptop untuk kantor',
            'intent' => 'product_recommendation',
            'intent_source' => 'classifier',
            'llm_mode' => 'live',
            'guardrail_blocked' => false,
            'guardrail_reason' => null,
            'escalate_to_pic' => false,
            'retrieved_products' => [[
                'product_id' => 'WK-010',
                'score' => 0.052787,
                'flags' => [],
            ]],
            'warnings' => [],
            'answer' => 'Jawaban berdasarkan katalog produk.',
        ], $overrides);
    }
}
