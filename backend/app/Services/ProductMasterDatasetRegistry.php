<?php

namespace App\Services;

use RuntimeException;

class ProductMasterDatasetRegistry
{
    private const AVAILABILITY_STATUSES = ['listed', 'on_request', 'discontinued', 'not_sold', 'needs_review'];

    public function fingerprint(string $path): string
    {
        $fingerprint = hash_file('sha256', $path);
        if ($fingerprint === false) {
            throw new RuntimeException('Fingerprint dataset tidak dapat dihitung.');
        }

        return $fingerprint;
    }

    /** @return array{dataset: ?string, fingerprint: string, provenance: ?string, availability: array<string, string>} */
    public function availabilityFor(string $path, array $productCodes): array
    {
        $fingerprint = $this->fingerprint($path);
        $matches = [];
        foreach (config('product_master.datasets', []) as $dataset => $definition) {
            if (! is_array($definition) || ! is_string($definition['sha256'] ?? null)) {
                throw new RuntimeException("Konfigurasi fingerprint dataset {$dataset} tidak valid.");
            }
            if (hash_equals(strtolower($definition['sha256']), $fingerprint)) {
                $matches[$dataset] = $definition;
            }
        }

        if (count($matches) > 1) {
            throw new RuntimeException('Fingerprint dataset bertabrakan pada beberapa mapping versi.');
        }

        if ($matches === []) {
            return ['dataset' => null, 'fingerprint' => $fingerprint, 'provenance' => null, 'availability' => []];
        }

        $dataset = array_key_first($matches);
        $definition = $matches[$dataset];
        $knownCodes = array_fill_keys($productCodes, true);
        $availability = [];
        foreach ($definition['availability'] ?? [] as $entry) {
            if (! is_array($entry)) {
                throw new RuntimeException("Mapping availability {$dataset} harus berupa daftar object.");
            }

            $code = $entry['product_code'] ?? null;
            $status = $entry['availability_status'] ?? null;
            if (! is_string($code) || trim($code) === '' || ! is_string($status) || ! in_array($status, self::AVAILABILITY_STATUSES, true)) {
                throw new RuntimeException("Entry mapping availability {$dataset} tidak valid.");
            }
            if (isset($availability[$code])) {
                throw new RuntimeException("Mapping availability duplikat atau konflik untuk {$code} pada {$dataset}.");
            }
            if (! isset($knownCodes[$code])) {
                throw new RuntimeException("Mapping availability {$dataset} mengacu ke product_code yang tidak ada: {$code}.");
            }

            $availability[$code] = $status;
        }

        return [
            'dataset' => $dataset,
            'fingerprint' => $fingerprint,
            'provenance' => $definition['provenance'] ?? null,
            'availability' => $availability,
        ];
    }

    /** @return array<string, string> */
    public function approvedAvailability(string $dataset): array
    {
        $definition = config("product_master.datasets.{$dataset}");
        if (! is_array($definition)) {
            throw new RuntimeException("Dataset {$dataset} tidak memiliki mapping terdaftar.");
        }

        $mapping = [];
        foreach ($definition['availability'] ?? [] as $entry) {
            if (! is_array($entry)) {
                throw new RuntimeException("Mapping availability {$dataset} tidak valid.");
            }

            $code = $entry['product_code'] ?? null;
            $status = $entry['availability_status'] ?? null;
            if (! is_string($code) || ! is_string($status) || ! in_array($status, self::AVAILABILITY_STATUSES, true)) {
                throw new RuntimeException("Entry mapping availability {$dataset} tidak valid.");
            }
            if (isset($mapping[$code])) {
                throw new RuntimeException("Mapping availability duplikat atau konflik untuk {$code} pada {$dataset}.");
            }
            $mapping[$code] = $status;
        }

        return $mapping;
    }

    public function assertFingerprint(string $path, string $dataset): string
    {
        $definition = config("product_master.datasets.{$dataset}");
        if (! is_array($definition) || ! is_string($definition['sha256'] ?? null)) {
            throw new RuntimeException("Dataset {$dataset} tidak terdaftar atau fingerprint-nya tidak valid.");
        }

        $fingerprint = $this->fingerprint($path);
        if (! hash_equals(strtolower($definition['sha256']), $fingerprint)) {
            throw new RuntimeException("Fingerprint file tidak cocok dengan dataset terdaftar {$dataset}; operasi ditolak.");
        }

        $codes = [];
        $file = new \SplFileObject($path, 'r');
        while (! $file->eof()) {
            $line = trim((string) $file->fgets());
            if ($line === '') {
                continue;
            }
            try {
                $record = json_decode($line, true, 512, JSON_THROW_ON_ERROR);
            } catch (\JsonException $exception) {
                throw new RuntimeException("JSONL dataset {$dataset} tidak valid saat verifikasi mapping.", previous: $exception);
            }
            if (! is_array($record) || ! is_string($record['product_id'] ?? null)) {
                throw new RuntimeException("Record dataset {$dataset} tidak memiliki product_id string.");
            }
            $codes[] = $record['product_id'];
        }

        $resolved = $this->availabilityFor($path, $codes);
        if ($resolved['dataset'] !== $dataset) {
            throw new RuntimeException("Mapping dataset yang ditemukan tidak cocok dengan versi {$dataset}.");
        }

        return $fingerprint;
    }
}
