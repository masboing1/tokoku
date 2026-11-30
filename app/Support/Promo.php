<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class Promo
{
    // Sama dengan statusPromo_ di Kode.gs
    public static function status(object $p): string
    {
        if ($p->status !== 'aktif') {
            return 'nonaktif';
        }

        $hari = now()->toDateString();
        $mulai = (string) $p->mulai;
        $selesai = (string) $p->selesai;

        if ($mulai && $hari < $mulai) {
            return 'terjadwal';
        }
        if ($selesai && $hari > $selesai) {
            return 'berakhir';
        }

        return 'aktif';
    }

    // Sama dengan cariPromoBerlaku_ di Kode.gs
    public static function berlaku(string $kode): object
    {
        $k = strtoupper(trim($kode));
        $p = DB::table('promo')->whereRaw('UPPER(kode) = ?', [$k])->first();

        if (! $p || self::status($p) !== 'aktif') {
            throw new \RuntimeException('Kode promo tidak valid atau sudah tidak berlaku.');
        }

        return $p;
    }

    // Sama dengan hitungDiskonPromo_ di Kode.gs.
    // $lines: [['id_produk' => ..., 'kategori' => ..., 'sub' => ...], ...]
    public static function hitungDiskon(object $p, array $lines, int $subtotal): int
    {
        if ($subtotal < (float) $p->min_belanja) {
            return 0;
        }

        $basis = $subtotal;
        if ($p->cakupan === 'produk') {
            $basis = array_sum(array_map(
                fn ($l) => $l['id_produk'] === (string) $p->target ? $l['sub'] : 0,
                $lines
            ));
        } elseif ($p->cakupan === 'kategori') {
            $basis = array_sum(array_map(
                fn ($l) => (string) $l['kategori'] === (string) $p->target ? $l['sub'] : 0,
                $lines
            ));
        }

        if ($basis <= 0) {
            return 0;
        }

        $nilai = (float) $p->nilai;
        $d = $p->jenis === 'persen'
            ? (int) round($basis * $nilai / 100)
            : (int) min($nilai, $basis);

        return max(0, min($d, $subtotal));
    }
}
