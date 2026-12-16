<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

class ProductVisibilityService
{
    public function __construct(private readonly ProductMasterDatasetRegistry $registry) {}

    public function publish(string $path, string $dataset, bool $dryRun = false, bool $deactivateConflicts = false): array
    {
        $fingerprint = $this->registry->assertFingerprint($path, $dataset);
        $availability = $this->registry->approvedAvailability($dataset);
        $missingColumns = $this->missingColumns();
        $base = [
            'dataset_version' => $dataset,
            'dataset_sha256' => $fingerprint,
            'proposed_public_eligible' => count(array_filter($availability, fn (string $status): bool => $this->isEligible($status))),
            'proposed_non_public' => count($availability) - count(array_filter($availability, fn (string $status): bool => $this->isEligible($status))),
            'missing_database_columns' => $missingColumns,
        ];

        if ($missingColumns !== []) {
            if (! $dryRun) {
                throw new RuntimeException('Skema belum siap untuk publikasi: '.implode(', ', $missingColumns).'.');
            }

            $present = [];
            if (Schema::hasTable('products') && Schema::hasColumn('products', 'product_code')) {
                $present = DB::table('products')->whereIn('product_code', array_keys($availability))
                    ->pluck('product_code')->all();
            }

            return $base + [
                'activate' => [],
                'deactivate_conflicts' => [],
                'active_non_public_conflicts' => [],
                'classification_conflicts' => [],
                'classification_unverified' => $present,
                'missing_products' => array_values(array_diff(array_keys($availability), $present)),
                'writes_performed' => false,
            ];
        }

        $report = $this->inspectProducts($availability);
        $report = $base + $report;
        $report['classification_unverified'] = [];
        $report['deactivate_conflicts'] = $deactivateConflicts ? $report['active_non_public_conflicts'] : [];
        $report['writes_performed'] = false;

        if ($dryRun) {
            return $report;
        }

        if ($report['missing_products'] !== []) {
            throw new RuntimeException('Sebagian produk dataset belum diimpor; publikasi seluruh dataset dibatalkan.');
        }
        if ($report['classification_conflicts'] !== []) {
            throw new RuntimeException('Status produk berbeda dari mapping yang disetujui; publikasi dibatalkan.');
        }
        if ($report['active_non_public_conflicts'] !== [] && ! $deactivateConflicts) {
            throw new RuntimeException('Ada produk non-publik yang masih aktif. Review laporan atau gunakan opsi remediasi eksplisit setelah persetujuan.');
        }

        return DB::transaction(function () use ($availability, $deactivateConflicts, $dataset, $fingerprint): array {
            $products = Product::query()->whereIn('product_code', array_keys($availability))
                ->lockForUpdate()->get()->keyBy('product_code');
            $missing = array_values(array_diff(array_keys($availability), $products->keys()->all()));
            $classificationConflicts = [];
            $activate = [];
            $activeNonPublic = [];

            foreach ($availability as $code => $status) {
                $product = $products->get($code);
                if ($product === null) {
                    continue;
                }
                if ($product->availability_status !== $status) {
                    $classificationConflicts[] = $code;

                    continue;
                }
                if ($this->isEligible($status) && ! $product->is_active) {
                    $activate[] = $code;
                } elseif (! $this->isEligible($status) && $product->is_active) {
                    $activeNonPublic[] = $code;
                }
            }

            if ($missing !== [] || $classificationConflicts !== [] || ($activeNonPublic !== [] && ! $deactivateConflicts)) {
                throw new RuntimeException('Kondisi produk berubah saat publikasi; transaksi dibatalkan tanpa perubahan.');
            }

            foreach ($activate as $code) {
                $products->get($code)->forceFill(['is_active' => true])->save();
            }
            if ($deactivateConflicts) {
                foreach ($activeNonPublic as $code) {
                    $products->get($code)->forceFill(['is_active' => false])->save();
                }
            }

            return [
                'dataset_version' => $dataset,
                'dataset_sha256' => $fingerprint,
                'published' => count($activate),
                'deactivated_conflicts' => $deactivateConflicts ? count($activeNonPublic) : 0,
                'already_correct' => count($availability) - count($activate) - ($deactivateConflicts ? count($activeNonPublic) : 0),
                'writes_performed' => $activate !== [] || ($deactivateConflicts && $activeNonPublic !== []),
            ];
        });
    }

    private function inspectProducts(array $availability): array
    {
        $products = Product::query()->whereIn('product_code', array_keys($availability))->get()->keyBy('product_code');
        $missing = [];
        $activate = [];
        $activeNonPublic = [];
        $classificationConflicts = [];

        foreach ($availability as $code => $status) {
            $product = $products->get($code);
            if ($product === null) {
                $missing[] = $code;

                continue;
            }
            if ($product->availability_status !== $status) {
                $classificationConflicts[] = $code;

                continue;
            }
            if ($this->isEligible($status) && ! $product->is_active) {
                $activate[] = $code;
            } elseif (! $this->isEligible($status) && $product->is_active) {
                $activeNonPublic[] = $code;
            }
        }

        return [
            'activate' => $activate,
            'active_non_public_conflicts' => $activeNonPublic,
            'classification_conflicts' => $classificationConflicts,
            'missing_products' => $missing,
        ];
    }

    private function missingColumns(): array
    {
        if (! Schema::hasTable('products')) {
            return ['products table'];
        }

        return array_values(array_filter(
            ['product_code', 'availability_status', 'is_active'],
            fn (string $column): bool => ! Schema::hasColumn('products', $column),
        ));
    }

    private function isEligible(string $status): bool
    {
        return in_array($status, config('product_master.public_availability_statuses', ['listed', 'on_request']), true);
    }
}
