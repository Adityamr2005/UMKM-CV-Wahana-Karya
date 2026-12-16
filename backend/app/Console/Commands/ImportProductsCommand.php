<?php

namespace App\Console\Commands;

use App\Services\ProductImportService;
use Illuminate\Console\Command;
use RuntimeException;

class ImportProductsCommand extends Command
{
    protected $signature = 'catalog-iq:import-products
                            {path? : Path JSONL relative to backend/ or an absolute path}
                            {--dry-run : Validate and preview without writing to the database}
                            {--allow-provisional-category-mappings : Explicitly allow provisional source-type mappings}';

    protected $description = 'Validate and import Product Master JSONL records by product_code';

    public function handle(ProductImportService $importer): int
    {
        $argument = $this->argument('path')
            ?? 'storage/app/private/product-master/product_master_v8.jsonl';
        $path = $this->isAbsolutePath($argument) ? $argument : base_path($argument);
        $dryRun = (bool) $this->option('dry-run');

        try {
            $report = $importer->import($path, $dryRun, (bool) $this->option('allow-provisional-category-mappings'));
        } catch (RuntimeException $exception) {
            $this->components->error($exception->getMessage());

            return self::FAILURE;
        }

        $this->components->info($dryRun ? 'Dry-run: tidak ada penulisan database.' : 'Import berhasil dalam satu transaksi.');
        foreach ($report as $key => $value) {
            $this->line($key.': '.(is_array($value)
                ? json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
                : (is_bool($value) ? ($value ? 'true' : 'false') : $value)));
        }

        if ($dryRun && ($report['missing_database_columns'] !== [] || $report['missing_categories_in_database'] !== [])) {
            $this->components->warn('Target belum siap. Terapkan migration dan pastikan kategori tersedia hanya setelah review/approval.');
        }

        return self::SUCCESS;
    }

    private function isAbsolutePath(string $path): bool
    {
        return str_starts_with($path, DIRECTORY_SEPARATOR)
            || preg_match('/^[A-Za-z]:[\\\\\/]/', $path) === 1;
    }
}
