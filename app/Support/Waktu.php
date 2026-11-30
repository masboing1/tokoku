<?php

namespace App\Support;

use Carbon\Carbon;

class Waktu
{
    // Selisih hari dari hari ini. Positif = belum kedaluwarsa. Sama dengan sisaHari_ di Kode.gs
    public static function sisaHari(?string $tgl): ?int
    {
        if (! $tgl) {
            return null;
        }

        return (int) now()->startOfDay()->diffInDays(Carbon::parse($tgl)->startOfDay(), false);
    }

    // Mengembalikan tanggal format YYYY-MM-DD yang valid, atau null
    public static function valid(mixed $v): ?string
    {
        $t = (string) $v;
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $t)) {
            return null;
        }

        [$y, $m, $d] = array_map('intval', explode('-', $t));

        return checkdate($m, $d, $y) ? $t : null;
    }
}
