<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('simulated_search_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('source_dataset_id', 120);
            $table->string('source_search_id', 120);
            $table->string('source_label', 40);
            $table->string('query', 120);
            $table->string('category_filter', 80);
            $table->string('sort_by', 40);
            $table->string('device', 40);
            $table->unsignedInteger('results_count');
            $table->json('matched_product_codes');
            $table->boolean('converted_to_inquiry')->nullable();
            $table->string('source_timestamp_original', 100)->nullable();
            $table->string('source_timezone', 40);
            $table->timestamp('timestamp_utc');
            $table->json('import_provenance');
            $table->timestamps();

            $table->unique(['source_dataset_id', 'source_search_id'], 'sim_search_source_unique');
            $table->index(['timestamp_utc', 'category_filter'], 'sim_search_date_category_idx');
            $table->index('query');
        });

        Schema::create('orders', function (Blueprint $table): void {
            $table->id();
            $table->string('source_dataset_id', 120);
            $table->string('source_order_id', 120);
            $table->string('source_type', 20);
            $table->string('source_label', 40);
            $table->string('order_timestamp_original', 100)->nullable();
            $table->string('source_timezone', 40);
            $table->timestamp('order_timestamp_utc');
            $table->timestamp('estimated_arrival_utc')->nullable();
            $table->date('shipment_start_date')->nullable();
            $table->date('requested_arrival_date')->nullable();
            $table->string('procurement_method', 120)->nullable();
            $table->string('order_status', 160)->nullable();
            $table->string('payment_status', 160)->nullable();
            $table->string('shipping_status', 160)->nullable();
            $table->unsignedBigInteger('subtotal_amount');
            $table->unsignedBigInteger('shipping_amount');
            $table->unsignedBigInteger('tax_amount');
            $table->decimal('tax_rate', 5, 4);
            $table->unsignedBigInteger('total_amount');
            $table->json('import_provenance');
            $table->timestamps();

            $table->unique(['source_type', 'source_order_id'], 'orders_source_id_unique');
            $table->index(['source_type', 'order_timestamp_utc'], 'orders_source_date_idx');
            $table->index(['source_type', 'procurement_method'], 'orders_source_procurement_idx');
            $table->index(['source_type', 'order_status'], 'orders_source_status_idx');
        });

        Schema::create('order_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('source_item_id', 120);
            $table->string('source_product_code', 100)->nullable();
            $table->string('historical_product_name', 500)->nullable();
            $table->string('product_match_status', 40);
            $table->unsignedInteger('quantity');
            $table->unsignedBigInteger('historical_subtotal');
            $table->timestamps();

            $table->unique(['order_id', 'source_item_id'], 'order_items_source_id_unique');
            $table->index(['source_product_code', 'product_match_status'], 'order_items_source_product_idx');
            $table->index(['product_id', 'product_match_status'], 'order_items_product_match_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('simulated_search_logs');
    }
};
