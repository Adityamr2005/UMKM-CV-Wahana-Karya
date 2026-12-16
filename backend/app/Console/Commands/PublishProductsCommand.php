<?php

namespace App\Console\Commands;

use App\Services\ProductVisibilityService;
use Illuminate\Console\Command;
use RuntimeException;

class PublishProductsCommand extends Command
{
    protected $signature = 'catalog-iq:publish-products
                            {--dataset=product_master_v8 : Registered dataset version to publish}
                            {--path= : Dataset JSONL path relative to backend/ or an absolute path}
                            {--dry-run : Preview publication changes without writing}
                            {--deactivate-conflicts : Explicitly deactivate active non-public records in this dataset}';

    protected $description = 'Explicitly publish eligible products from a fingerprint-verified Product Master dataset';

    public function handle(ProductVisibilityService $visibility): int
    {
        $argument = $this->option('path') ?: 'storage/app/private/product-master/product_master_v8.jsonl';
        $path = $this->isAbsolutePath($argument) ? $argument : base_path($argument);

        try {
            $report = $visibility->publish(
                $path,
                (string) $this->option('dataset'),
                (bool) $this->option('dry-run'),
                (bool) $this->option('deactivate-conflicts'),
            );
        } catch (RuntimeException $exception) {
            $this->components->error($exception->getMessage());

            return self::FAILURE;
        }

        $this->components->info($this->option('dry-run') ? 'Dry-run publikasi: tidak ada penulisan database.' : 'Operasi publikasi selesai.');
        foreach ($report as $key => $value) {
            $this->line($key.': '.(is_array($value)
                ? json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
                : (is_bool($value) ? ($value ? 'true' : 'false') : $value)));
        }

        return self::SUCCESS;
    }

    private function isAbsolutePath(string $path): bool
    {
        return str_starts_with($path, DIRECTORY_SEPARATOR)
            || preg_match('/^[A-Za-z]:[\\\\\/]/', $path) === 1;
    }
}
