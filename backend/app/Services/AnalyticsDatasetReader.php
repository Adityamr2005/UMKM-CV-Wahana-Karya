<?php

namespace App\Services;

use JsonException;
use RuntimeException;

class AnalyticsDatasetReader
{
    /** @return array{metadata: array, records: array, file_sha256: string} */
    public function read(string $path): array
    {
        if (! is_file($path) || ! is_readable($path)) {
            throw new RuntimeException('File dataset tidak ditemukan atau tidak dapat dibaca.');
        }

        $contents = file_get_contents($path);

        if ($contents === false || preg_match('//u', $contents) !== 1) {
            throw new RuntimeException('Dataset harus berupa JSON UTF-8 yang valid.');
        }

        try {
            $payload = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            throw new RuntimeException('Dataset bukan JSON yang valid.');
        }

        if (! is_array($payload)
            || ($payload['schema_version'] ?? null) !== 1
            || ! is_array($payload['metadata'] ?? null)
            || ! is_array($payload['records'] ?? null)
            || ! array_is_list($payload['records'])) {
            throw new RuntimeException('Struktur dataset tidak sesuai schema_version 1.');
        }

        $metadata = $payload['metadata'];
        $datasetId = $metadata['dataset_id'] ?? null;
        $sourceFingerprint = $metadata['source_fingerprint'] ?? null;
        $sourceFilename = $metadata['source_filename'] ?? null;

        if (! is_string($datasetId) || trim($datasetId) === '' || mb_strlen($datasetId) > 120) {
            throw new RuntimeException('metadata.dataset_id wajib berupa string 1-120 karakter.');
        }

        if (! is_string($sourceFilename) || trim($sourceFilename) === '' || mb_strlen($sourceFilename) > 255) {
            throw new RuntimeException('metadata.source_filename wajib diisi.');
        }

        if (! is_string($sourceFingerprint) || preg_match('/\A[a-f0-9]{64}\z/i', $sourceFingerprint) !== 1) {
            throw new RuntimeException('metadata.source_fingerprint harus berupa SHA-256 hex.');
        }

        if (count($payload['records']) > 10000) {
            throw new RuntimeException('Dataset melebihi batas 10.000 record per impor.');
        }

        return [
            'metadata' => $metadata,
            'records' => $payload['records'],
            'file_sha256' => hash('sha256', $contents),
        ];
    }

    public function provenance(array $metadata, string $fileSha256): array
    {
        return [
            'source_dataset_id' => $metadata['dataset_id'],
            'source_filename' => $metadata['source_filename'],
            'source_fingerprint' => strtolower($metadata['source_fingerprint']),
            'prepared_file_sha256' => $fileSha256,
            'source_version' => $metadata['source_version'] ?? null,
            'imported_at_utc' => now('UTC')->toIso8601String(),
        ];
    }
}
