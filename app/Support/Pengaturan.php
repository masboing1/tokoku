<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class Pengaturan
{
    // Nilai default sama dengan bacaPengaturan_ di Kode.gs
    public static function baca(): array
    {
        $p = DB::table('pengaturan')->pluck('nilai', 'kunci');
        $angka = fn ($k, $def) => (int) ($p[$k] ?? $def) ?: $def;

        return [
            'nama_toko' => ($p['nama_toko'] ?? '') ?: 'Tokoku',
            'logo_url' => (string) ($p['logo_url'] ?? ''),
            'gaya_kasir' => ($p['gaya_kasir'] ?? 'form') === 'grid' ? 'grid' : 'form',
            'diskon_maks' => $angka('diskon_kasir_maks_persen', 25),
            'peringatan_hari' => $angka('peringatan_kedaluwarsa_hari', 7),
            'poin_per_rupiah' => $angka('poin_per_rupiah', 10000),
            'poin_minimal' => $angka('poin_minimal_tukar', 100),
            'nilai_poin' => $angka('nilai_rupiah_per_poin', 100),
            'selisih_maks' => $angka('selisih_opname_maks_unit', 10),
        ];
    }
}
