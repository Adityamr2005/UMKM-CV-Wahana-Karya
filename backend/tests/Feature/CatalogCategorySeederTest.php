<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Database\Seeders\CatalogCategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogCategorySeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_category_seeder_is_idempotent_and_preserves_existing_rows_and_fields(): void
    {
        $existing = Category::query()->create(['slug' => 'laptop', 'name' => 'Manually Approved Laptop Label']);

        $this->seed(CatalogCategorySeeder::class);
        $this->seed(CatalogCategorySeeder::class);

        $this->assertSame($existing->id, Category::query()->where('slug', 'laptop')->value('id'));
        $this->assertSame('Manually Approved Laptop Label', Category::query()->where('slug', 'laptop')->value('name'));
        $this->assertSame(6, Category::query()->count());
        $this->assertDatabaseMissing('categories', ['slug' => 'all']);
        $this->assertSame(0, Product::query()->count());
    }

    public function test_seeder_uses_the_existing_frontend_category_slugs_and_names(): void
    {
        $this->seed(CatalogCategorySeeder::class);

        $expected = [
            'laptop' => 'Laptop & Notebook',
            'desktop' => 'PC Desktop & AIO',
            'networking' => 'Jaringan & Networking',
            'printer' => 'Printer & Scanner',
            'server' => 'Server & Storage',
            'accessories' => 'Aksesoris & Periferal',
        ];
        ksort($expected);

        $this->assertSame($expected, Category::query()->orderBy('slug')->pluck('name', 'slug')->all());
    }

    public function test_seeder_preserves_unrelated_category_records(): void
    {
        $unrelated = Category::query()->create(['slug' => 'special-orders', 'name' => 'Manually Managed Category']);

        $this->seed(CatalogCategorySeeder::class);

        $this->assertDatabaseHas('categories', [
            'id' => $unrelated->id,
            'slug' => 'special-orders',
            'name' => 'Manually Managed Category',
        ]);
        $this->assertSame(7, Category::query()->count());
    }
}
