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
     * Pilih promo produk/kategori dan promo struk terbaik secara terpisah.
     * Promo struk dihitung setelah potongan promo produk/kategori.
     *
     * @param  array<int, array{id_produk: string, kategori: string, qty: float, sub: int}>  $lines
     * @return array{kode: string, nama: string, diskon: int, diskon_produk: int, diskon_struk: int, diskon_per_produk: array<string, int>, promo_produk: ?array{kode: string, nama: string, diskon: int, cakupan: string, target: ?string}, promo_struk: ?array{kode: string, nama: string, diskon: int}}|null
     */
    public static function otomatis(array $lines, int $subtotal): ?array
    {
        $terbaikProduk = null;
        $daftarPromoStruk = [];
        $prioritasCakupan = ['produk' => 3, 'kategori' => 2, 'struk' => 1];
        $hariIni = now()->toDateString();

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

            $diskon = self::hitungDiskon($promo, $lines, $subtotal);
            if ($diskon <= 0) {
                continue;
            }

            $calon = [
                'kode' => (string) $promo->kode,
                'nama' => (string) $promo->nama,
                'jenis' => (string) $promo->jenis,
                'nilai' => (float) $promo->nilai,
                'diskon' => $diskon,
                'cakupan' => (string) $promo->cakupan,
                'target' => $promo->target !== null ? (string) $promo->target : null,
                'prioritas' => $prioritasCakupan[$promo->cakupan] ?? 0,
            ];

            if (
                $terbaikProduk === null
                || $calon['diskon'] > $terbaikProduk['diskon']
                || ($calon['diskon'] === $terbaikProduk['diskon'] && $calon['prioritas'] > $terbaikProduk['prioritas'])
            ) {
                $terbaikProduk = $calon;
            }
        }

        $diskonProduk = (int) ($terbaikProduk['diskon'] ?? 0);
        $diskonPerProduk = $terbaikProduk
            ? self::alokasiDiskon((object) $terbaikProduk, $lines, $diskonProduk)
            : [];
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

        if ($terbaikProduk === null && $terbaikStruk === null) {
            return null;
        }

        return [
            'kode' => implode('+', array_filter([
                $terbaikProduk['kode'] ?? null,
                $terbaikStruk['kode'] ?? null,
            ])),
            'nama' => implode(' + ', array_filter([
                $terbaikProduk['nama'] ?? null,
                $terbaikStruk['nama'] ?? null,
            ])),
            'diskon' => $diskonProduk + (int) ($terbaikStruk['diskon'] ?? 0),
            'diskon_produk' => $diskonProduk,
            'diskon_struk' => (int) ($terbaikStruk['diskon'] ?? 0),
            'diskon_per_produk' => $diskonPerProduk,
            'promo_produk' => $terbaikProduk ? [
                'kode' => $terbaikProduk['kode'],
                'nama' => $terbaikProduk['nama'],
                'diskon' => $diskonProduk,
                'cakupan' => $terbaikProduk['cakupan'],
                'target' => $terbaikProduk['target'],
            ] : null,
            'promo_struk' => $terbaikStruk,
        ];
    }

    /**
     * Alokasikan diskon promo produk atau kategori ke masing-masing produk.
     * Promo struk tetap ditampilkan sebagai diskon transaksi.
     *
     * @param  array<int, array{id_produk: string, kategori: string, qty: float, sub: int}>  $lines
     * @return array<string, int>
     */
    private static function alokasiDiskon(object $promo, array $lines, int $diskon): array
    {
        if ($promo->cakupan === 'struk' || $diskon <= 0) {
            return [];
        }

        $eligible = array_values(array_filter($lines, function (array $line) use ($promo): bool {
            return $promo->cakupan === 'produk'
                ? $line['id_produk'] === (string) $promo->target
                : $line['kategori'] === (string) $promo->target;
        }));
        $basis = array_sum(array_column($eligible, 'sub'));
        if ($basis <= 0) {
            return [];
        }

        $alokasi = [];
        $sisa = $diskon;
        $jumlahBaris = count($eligible);
        foreach ($eligible as $index => $line) {
            if ($index === $jumlahBaris - 1) {
                $bagian = $sisa;
            } elseif ($promo->jenis === 'nominal') {
                $bagian = (int) round((float) $promo->nilai * $line['qty']);
            } else {
                $bagian = (int) round($diskon * $line['sub'] / $basis);
            }
            $bagian = min($sisa, $bagian, $line['sub']);
            $alokasi[$line['id_produk']] = ($alokasi[$line['id_produk']] ?? 0) + $bagian;
            $sisa -= $bagian;
        }

        if ($sisa > 0 && $alokasi !== []) {
            $idProduk = array_key_last($alokasi);
            $alokasi[$idProduk] += $sisa;
        }

        return $alokasi;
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
