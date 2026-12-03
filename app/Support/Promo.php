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

        /**
     * Setiap item mendapat promo produk/kategori terbaiknya sendiri, sehingga beberapa
     * promo bisa berlaku bersamaan di satu keranjang. Promo struk dihitung setelah diskon item.
     *
     * @param  array<int, array{id_produk: string, kategori: string, qty: float, sub: int}>  $lines
     * @return array<string, mixed>|null
     */
    public static function otomatis(array $lines, int $subtotal): ?array
    {
        $hariIni = now()->toDateString();
        $promoProduk = [];
        $daftarPromoStruk = [];

        foreach (DB::table('promo')
            ->where('status', 'aktif')
            ->where('mulai', '<=', $hariIni)
            ->where('selesai', '>=', $hariIni)
            ->orderBy('kode')
            ->get() as $promo) {
            if (self::status($promo) !== 'aktif') {
                continue;
            }

            if ($promo->cakupan === 'struk') {
                $daftarPromoStruk[] = $promo;

                continue;
            }

            if ($subtotal < (float) $promo->min_belanja) {
                continue;
            }

            $promoProduk[] = $promo;
        }

        $diskonPerProduk = [];
        $promoPerProduk = [];
        $promoTerpakai = [];
        $diskonProduk = 0;

        foreach ($lines as $line) {
            $terbaik = null;
            $diskonTerbaik = 0;
            $prioritasTerbaik = 0;

            foreach ($promoProduk as $promo) {
                if (! self::berlakuUntukBaris($promo, $line)) {
                    continue;
                }

                $diskon = self::diskonBaris($promo, $line);
                if ($diskon <= 0) {
                    continue;
                }

                $prioritas = $promo->cakupan === 'produk' ? 3 : 2;
                if ($diskon > $diskonTerbaik || ($diskon === $diskonTerbaik && $prioritas > $prioritasTerbaik)) {
                    $terbaik = $promo;
                    $diskonTerbaik = $diskon;
                    $prioritasTerbaik = $prioritas;
                }
            }

            if ($terbaik === null) {
                continue;
            }

            $diskonPerProduk[$line['id_produk']] = $diskonTerbaik;
            $promoPerProduk[$line['id_produk']] = [
                'kode' => (string) $terbaik->kode,
                'nama' => (string) $terbaik->nama,
                'diskon' => $diskonTerbaik,
            ];
            $diskonProduk += $diskonTerbaik;

            if (! in_array((string) $terbaik->kode, array_column($promoTerpakai, 'kode'), true)) {
                $promoTerpakai[] = ['kode' => (string) $terbaik->kode, 'nama' => (string) $terbaik->nama];
            }
        }

        $subtotalSetelahDiskonProduk = max(0, $subtotal - $diskonProduk);
        $terbaikStruk = null;

        foreach ($daftarPromoStruk as $promo) {
            $diskon = self::hitungDiskon($promo, $lines, $subtotalSetelahDiskonProduk);
            if ($diskon <= 0) {
                continue;
            }

            if ($terbaikStruk === null || $diskon > $terbaikStruk['diskon']) {
                $terbaikStruk = [
                    'kode' => (string) $promo->kode,
                    'nama' => (string) $promo->nama,
                    'diskon' => $diskon,
                ];
            }
        }

        if ($promoTerpakai === [] && $terbaikStruk === null) {
            return null;
        }

        $kodeProduk = array_column($promoTerpakai, 'kode');
        $namaProduk = array_column($promoTerpakai, 'nama');

        return [
            'kode' => implode('+', array_filter(array_merge($kodeProduk, [$terbaikStruk['kode'] ?? null]))),
            'nama' => implode(' + ', array_filter(array_merge($namaProduk, [$terbaikStruk['nama'] ?? null]))),
            'diskon' => $diskonProduk + (int) ($terbaikStruk['diskon'] ?? 0),
            'diskon_produk' => $diskonProduk,
            'diskon_struk' => (int) ($terbaikStruk['diskon'] ?? 0),
            'diskon_per_produk' => $diskonPerProduk,
            'promo_per_produk' => $promoPerProduk,
            'promo_produk' => $promoTerpakai !== [] ? [
                'kode' => implode('+', $kodeProduk),
                'nama' => implode(' + ', $namaProduk),
                'diskon' => $diskonProduk,
            ] : null,
            'promo_struk' => $terbaikStruk,
        ];
    }

    private static function berlakuUntukBaris(object $promo, array $line): bool
    {
        if ($promo->cakupan === 'produk') {
            return $line['id_produk'] === (string) $promo->target;
        }

        return (string) $line['kategori'] === (string) $promo->target;
    }

    private static function diskonBaris(object $promo, array $line): int
    {
        $nilai = (float) $promo->nilai;
        $diskon = $promo->jenis === 'persen'
            ? (int) round($line['sub'] * $nilai / 100)
            : (int) round($nilai * $line['qty']);

        return max(0, min($diskon, $line['sub']));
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
        $jumlahUnit = array_sum(array_map(function (array $line) use ($p): float {
            if ($p->cakupan === 'produk') {
                return $line['id_produk'] === (string) $p->target ? $line['qty'] : 0;
            }
            if ($p->cakupan === 'kategori') {
                return $line['kategori'] === (string) $p->target ? $line['qty'] : 0;
            }

            return 0;
        }, $lines));
        $d = $p->jenis === 'persen'
            ? (int) round($basis * $nilai / 100)
            : (int) min($p->cakupan === 'struk' ? $nilai : $nilai * $jumlahUnit, $basis);

        return max(0, min($d, $subtotal));
    }
}
