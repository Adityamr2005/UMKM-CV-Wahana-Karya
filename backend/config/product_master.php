<?php

return [
    'category_map' => [
        'laptop' => 'laptop',
        'pc aio' => 'desktop',
        'printer' => 'printer',
        // Provisional compatibility mappings; keep until team approval is recorded.
        'video conference' => 'accessories',
        'lensa kamera' => 'accessories',
    ],
    'provisional_category_types' => ['video conference', 'lensa kamera'],

    'categories' => [
        ['slug' => 'laptop', 'name' => 'Laptop & Notebook'],
        ['slug' => 'desktop', 'name' => 'PC Desktop & AIO'],
        ['slug' => 'networking', 'name' => 'Jaringan & Networking'],
        ['slug' => 'printer', 'name' => 'Printer & Scanner'],
        ['slug' => 'server', 'name' => 'Server & Storage'],
        ['slug' => 'accessories', 'name' => 'Aksesoris & Periferal'],
    ],

    'public_availability_statuses' => ['listed', 'on_request'],

    'datasets' => [
        'product_master_v8' => [
            'sha256' => 'd502f60e34acef5468181a80802f0ace4df75c3b5077d100d25d92869003e8d0',
            'provenance' => 'Product Master v8 business notes reviewed 2026-12-11',
            'availability' => [
                ['product_code' => 'WK-001', 'availability_status' => 'on_request'],
                ['product_code' => 'WK-002', 'availability_status' => 'on_request'],
                ['product_code' => 'WK-003', 'availability_status' => 'listed'],
                ['product_code' => 'WK-004', 'availability_status' => 'on_request'],
                ['product_code' => 'WK-005', 'availability_status' => 'discontinued'],
                ['product_code' => 'WK-006', 'availability_status' => 'discontinued'],
                ['product_code' => 'WK-007', 'availability_status' => 'on_request'],
                ['product_code' => 'WK-008', 'availability_status' => 'not_sold'],
                ['product_code' => 'WK-009', 'availability_status' => 'on_request'],
                ['product_code' => 'WK-010', 'availability_status' => 'listed'],
                ['product_code' => 'WK-011', 'availability_status' => 'listed'],
            ],
        ],
    ],
];
