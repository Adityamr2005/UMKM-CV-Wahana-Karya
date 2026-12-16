<?php

namespace App\Services;

use App\Models\Product;

class PublicProductContent
{
    public function specifications(Product $product): array|object
    {
        $specifications = $product->specifications ?? [];
        $uncertain = array_fill_keys(array_map(
            fn (string|int $key): string => mb_strtolower((string) $key),
            array_keys((array) $product->specifications_uncertain),
        ), true);

        foreach ($specifications as $key => $value) {
            if (isset($uncertain[mb_strtolower((string) $key)])) {
                $specifications[$key] = 'Perlu konfirmasi.';

                continue;
            }

            if (is_string($value)) {
                $specifications[$key] = $this->sanitizeText($value);
            }
        }

        if ($specifications === []) {
            return (object) [];
        }

        return $specifications;
    }

    public function name(Product $product): string
    {
        $name = $this->sanitizeText($product->name);
        $uncertain = array_map('mb_strtolower', array_map(
            'strval',
            array_keys((array) $product->specifications_uncertain),
        ));

        if (preg_match('/\bM365B\b/i', $name) === 1
            && (in_array('software', $uncertain, true) || in_array('bundle', $uncertain, true))) {
            $name = preg_replace('/\s*\(paket perlu dikonfirmasi\)$/i', '', $name) ?? $name;

            return $name.' (paket perlu dikonfirmasi)';
        }

        if (in_array('sentuh', $uncertain, true) && preg_match('/touchscreen/i', $name) === 1) {
            return preg_replace('/\s*\(perlu konfirmasi\)$/i', '', $name).' (perlu konfirmasi)';
        }

        return $name;
    }

    private function sanitizeText(string $text): string
    {
        $text = preg_replace('/\b(?:Pak|Bapak|Bu|Ibu)\s+[\p{L}][\p{L}.-]*/u', 'pihak usaha', $text) ?? $text;
        $text = preg_replace_callback('/\b(?:brosur|sumber|referensi)\b[^.;,]*/iu', function (array $match): string {
            if (preg_match('/\b(?:regional|luar negeri|internasional|overseas)\b/iu', $match[0]) === 1) {
                return 'informasi regional; ketentuan lokal perlu dikonfirmasi';
            }

            return 'informasi ini perlu dikonfirmasi kepada pihak usaha';
        }, $text) ?? $text;
        $text = preg_replace('/\b(?:menurut|berdasarkan|mengacu pada)\s+(?:informasi|catatan)\s+[^.;,]+/iu', 'perlu konfirmasi kepada pihak usaha', $text) ?? $text;

        return trim($text);
    }
}
