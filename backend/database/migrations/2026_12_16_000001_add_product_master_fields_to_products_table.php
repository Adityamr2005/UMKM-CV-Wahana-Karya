<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            if (! Schema::hasColumn('products', 'listing_status')) {
                $table->string('listing_status', 120)->nullable();
            }

            if (! Schema::hasColumn('products', 'availability_status')) {
                $table->string('availability_status', 32)->nullable();
            }

            if (! Schema::hasColumn('products', 'source_product_type')) {
                $table->string('source_product_type', 120)->nullable();
            }

            if (! Schema::hasColumn('products', 'specifications_uncertain')) {
                $table->json('specifications_uncertain')->nullable();
            }

            if (! Schema::hasColumn('products', 'specifications_missing')) {
                $table->json('specifications_missing')->nullable();
            }

            if (! Schema::hasColumn('products', 'source_metadata')) {
                $table->json('source_metadata')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            foreach ([
                'listing_status',
                'availability_status',
                'source_product_type',
                'specifications_uncertain',
                'specifications_missing',
                'source_metadata',
            ] as $column) {
                if (Schema::hasColumn('products', $column)) {
                    $table->dropColumn($column);
                }
            }

            // product_code is owned by the preceding migration and is preserved.
        });
    }
};
