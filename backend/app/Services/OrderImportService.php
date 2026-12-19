<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

class OrderImportService
{
    public function __construct(private AnalyticsDatasetReader $reader) {}

    public function run(string $path, bool $execute = false): array
    {
        $dataset = $this->reader->read($path);
        $meta = $dataset['metadata'];
        $seen = [];
        $orders = [];
        $errors = [];
        foreach ($dataset['records'] as $i => $row) {
            $n = $i + 1;
            if (! is_array($row)) {
                $errors[] = "record {$n}: harus berupa object";

                continue;
            }
            $label = (string) ($row['source_label'] ?? $row['data_source'] ?? '');
            $type = $row['source_type'] ?? match (mb_strtolower($label)) {
                'real','actual' => 'actual','simulasi','simulated' => 'simulated',default => null
            };
            $id = trim((string) ($row['order_number'] ?? $row['source_order_id'] ?? ''));
            $key = $type.':'.$id;
            $e = [];
            if (! in_array($type, ['actual', 'simulated'], true)) {
                $e[] = 'source_type tidak valid';
            } if ($id === '' || mb_strlen($id) > 120) {
                $e[] = 'order_number wajib, maks 120';
            } if (isset($seen[$key])) {
                $e[] = 'order identifier duplikat';
            } $seen[$key] = true;
            $dt = $row['order_timestamp_utc'] ?? $row['tanggal_pesanan_utc'] ?? null;
            if (! is_string($dt) || ! $this->utc($dt)) {
                $e[] = 'tanggal_pesanan_utc harus ISO-8601 UTC';
            }
            $eta = $row['estimated_arrival_utc'] ?? $row['estimasi_tiba_utc'] ?? null;
            if ($eta !== null && (! is_string($eta) || ! $this->utc($eta))) {
                $e[] = 'estimasi_tiba_utc harus ISO-8601 UTC';
            }
            $amounts = [];
            foreach (['subtotal_amount' => ['subtotal_amount', 'historical_subtotal', 'harga_produk'], 'shipping_amount' => ['shipping_amount', 'shipping_cost', 'biaya_pengiriman'], 'tax_amount' => ['tax_amount', 'tax'], 'total_amount' => ['total_amount', 'total_order_value', 'total']] as $field => $aliases) {
                $v = null;
                foreach ($aliases as $a) {
                    if (array_key_exists($a, $row)) {
                        $v = $row[$a];
                        break;
                    }
                } if (! is_int($v) || $v < 0) {
                    $e[] = "{$field} harus integer nonnegatif";
                } else {
                    $amounts[$field] = $v;
                }
            }
            $qty = $row['quantity'] ?? $row['jumlah'] ?? null;
            if (! is_int($qty) || $qty < 1) {
                $e[] = 'quantity harus integer positif';
            }
            $rate = $row['tax_rate'] ?? ($type === 'actual' ? 0.11 : 0.12);
            if (! is_numeric($rate) || (float) $rate !== ($type === 'actual' ? 0.11 : 0.12)) {
                $e[] = 'tax_rate tidak sesuai source type';
            }
            if (count($amounts) === 4) {
                $expected = (int) floor($amounts['subtotal_amount'] * (float) $rate + 0.5);
                if ($expected !== $amounts['tax_amount']) {
                    $e[] = 'tax_amount tidak sesuai pembulatan half-up';
                }if ($amounts['total_amount'] !== $amounts['subtotal_amount'] + $amounts['shipping_amount'] + $amounts['tax_amount']) {
                    $e[] = 'total harus subtotal + shipping + tax';
                }
            }
            $status = (string) ($row['product_match_status'] ?? 'unverified');
            if (! in_array($status, ['matched', 'tentative', 'unmatched', 'unverified'], true)) {
                $e[] = 'product_match_status tidak valid';
            }
            $dates = [];
            foreach (['shipment_start_date' => ['shipment_start_date', 'mulai_dikirim_date'], 'requested_arrival_date' => ['requested_arrival_date', 'permintaan_tiba_date']] as $field => $aliases) {
                $v = null;
                foreach ($aliases as $a) {
                    if (isset($row[$a])) {
                        $v = $row[$a];
                        break;
                    }
                } if ($v !== null && ! $this->dateOnly($v)) {
                    $e[] = "{$field} harus YYYY-MM-DD";
                } $dates[$field] = $v;
            }
            if ($e) {
                foreach ($e as $msg) {
                    $errors[] = "record {$n}: {$msg}";
                }

                continue;
            }
            $productCode = $row['product_code'] ?? $row['source_product_code'] ?? null;
            $productId = null;
            if ($status === 'matched' && $productCode) {
                $productId = Product::query()->where('product_code', $productCode)->value('id');
                if (! $productId) {
                    $status = 'unmatched';
                }
            }
            $orders[] = ['source_dataset_id' => $meta['dataset_id'], 'source_order_id' => $id, 'source_type' => $type, 'source_label' => $label, 'order_timestamp_original' => $row['order_timestamp_original'] ?? $row['tanggal_pesanan_original'] ?? null, 'source_timezone' => $row['source_timezone'] ?? 'unknown', 'order_timestamp_utc' => $dt, 'estimated_arrival_utc' => $eta, 'shipment_start_date' => $dates['shipment_start_date'], 'requested_arrival_date' => $dates['requested_arrival_date'], 'procurement_method' => $row['procurement_method'] ?? $row['metode_pengadaan'] ?? null, 'order_status' => $row['order_status'] ?? $row['status_pesanan'] ?? null, 'payment_status' => $row['payment_status'] ?? $row['status_pembayaran'] ?? null, 'shipping_status' => $row['shipping_status'] ?? $row['status_pengiriman'] ?? null, 'subtotal_amount' => $amounts['subtotal_amount'], 'shipping_amount' => $amounts['shipping_amount'], 'tax_amount' => $amounts['tax_amount'], 'tax_rate' => number_format((float) $rate, 4, '.', ''), 'total_amount' => $amounts['total_amount'], 'import_provenance' => $this->reader->provenance($meta, $dataset['file_sha256']), 'item' => ['source_item_id' => (string) ($row['source_item_id'] ?? '1'), 'product_id' => $productId, 'source_product_code' => $productCode, 'historical_product_name' => $row['product_name'] ?? $row['nama_produk'] ?? null, 'product_match_status' => $status, 'quantity' => $qty, 'historical_subtotal' => $amounts['subtotal_amount']]];
        }
        $ready = Schema::hasTable('orders') && Schema::hasTable('order_items');
        if ($errors) {
            return ['input_records' => count($dataset['records']), 'valid_records' => count($orders), 'invalid_records' => count($errors), 'errors' => $errors, 'schema_ready' => $ready, 'writes_performed' => false];
        }
        $counts = ['created' => 0, 'updated' => 0, 'unchanged' => 0, 'skipped' => 0];
        if ($ready) {
            foreach ($orders as $r) {
                $q = Order::query()->where('source_type', $r['source_type'])->where('source_order_id', $r['source_order_id']);
                $counts[$q->exists() ? 'updated' : 'created']++;
            }
        }
        if ($execute && ! $ready) {
            throw new RuntimeException('Tabel orders/order_items belum tersedia; migrasi membutuhkan persetujuan.');
        }
        if ($execute) {
            DB::transaction(function () use ($orders) {
                foreach ($orders as $r) {
                    $item = $r['item'];
                    unset($r['item']);
                    $order = Order::query()->updateOrCreate(['source_type' => $r['source_type'], 'source_order_id' => $r['source_order_id']], $r);
                    $order->items()->updateOrCreate(['source_item_id' => $item['source_item_id']], $item);
                }
            });
        }

        return ['input_records' => count($dataset['records']), 'valid_records' => count($orders), 'invalid_records' => 0, 'errors' => [], 'schema_ready' => $ready, 'writes_performed' => $execute, 'counts' => $counts, 'actual' => $this->totals($orders, 'actual'), 'simulated' => $this->totals($orders, 'simulated'), 'unresolved_product_matches' => count(array_filter($orders, fn ($o) => $o['item']['product_match_status'] !== 'matched'))];
    }

    private function totals(array $rows, string $type): array
    {
        $set = array_filter($rows, fn ($r) => $r['source_type'] === $type);
        $n = count($set);

        return ['orders' => $n, 'quantity' => array_sum(array_column(array_map(fn ($r) => $r['item'], $set), 'quantity')), 'subtotal' => array_sum(array_column($set, 'subtotal_amount')), 'shipping' => array_sum(array_column($set, 'shipping_amount')), 'tax' => array_sum(array_column($set, 'tax_amount')), 'total' => array_sum(array_column($set, 'total_amount')), 'average_order_value' => $n ? round(array_sum(array_column($set, 'total_amount')) / $n, 2) : null];
    }

    private function utc(string $s): bool
    {
        try {
            $d = new \DateTimeImmutable($s);

            return preg_match('/(?:Z|\+00:00)$/i', $s) === 1 && $d->getOffset() === 0;
        } catch (\Throwable) {
            return false;
        }
    }

    private function dateOnly(string $s): bool
    {
        $d = \DateTimeImmutable::createFromFormat('!Y-m-d', $s);

        return $d !== false && $d->format('Y-m-d') === $s;
    }
}
