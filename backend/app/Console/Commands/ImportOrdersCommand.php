<?php

namespace App\Console\Commands;

use App\Services\OrderImportService;
use Illuminate\Console\Command;
use RuntimeException;

class ImportOrdersCommand extends Command
{
    protected $signature = 'catalog-iq:import-orders {path} {--dry-run} {--execute}';

    protected $description = 'Validate or import actual/simulated order datasets';

    public function handle(OrderImportService $service): int
    {
        if ($this->option('dry-run') && $this->option('execute')) {
            $this->error('Pilih salah satu: --dry-run atau --execute.');

            return self::FAILURE;
        }
        try {
            $result = $service->run($this->resolvePath($this->argument('path')), (bool) $this->option('execute'));
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }
        foreach ($result as $key => $value) {
            $this->line($key.': '.(is_array($value) ? json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : json_encode($value, JSON_UNESCAPED_UNICODE)));
        }

        return ($result['invalid_records'] ?? 0) > 0 ? self::FAILURE : self::SUCCESS;
    }

    private function resolvePath(string $path): string
    {
        return preg_match('/^[A-Za-z]:[\\\\\/]/', $path) || str_starts_with($path, DIRECTORY_SEPARATOR) ? $path : base_path($path);
    }
}
