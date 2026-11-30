<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PengaturanController extends Controller
{
    // Batas nilai angka: [minimum, maksimum]. Sama dengan PENGATURAN_ANGKA di Kode.gs
    private const ANGKA = [
        'diskon_kasir_maks_persen' => [0, 100],
        'peringatan_kedaluwarsa_hari' => [0, 365],
        'poin_per_rupiah' => [1, 10000000],
        'poin_minimal_tukar' => [1, 100000],
        'nilai_rupiah_per_poin' => [1, 1000000],
    ];

    // Sama dengan getIdentitasPublik di Kode.gs. Bisa dipanggil sebelum login.
    public function getIdentitasPublik(Request $request): array
    {
        $p = $this->bacaPengaturan();

        return ['nama_toko' => $p['nama_toko'], 'logo_url' => $p['logo_url']];
    }

    // Sama dengan getPengaturan di Kode.gs
    public function getPengaturan(Request $request): array
    {
        return $this->bacaPengaturan();
    }

    // Sama dengan simpanPengaturan di Kode.gs. Semua angka divalidasi sebelum ada yang ditulis.
    public function simpanPengaturan(Request $request, array $data): array
    {
        $user = $this->wajibRole(['admin']);

        $angka = [];
        foreach (self::ANGKA as $k => [$min, $max]) {
            if (! array_key_exists($k, $data)) {
                continue;
            }
            $v = (float) $data[$k];
            if (! is_finite($v) || $v < $min || $v > $max) {
                throw new \RuntimeException('Nilai '.str_replace('_', ' ', $k)." harus antara {$min} dan {$max}.");
            }
            $angka[$k] = (string) (int) round($v);
        }

        if (array_key_exists('gaya_kasir', $data) && ! in_array($data['gaya_kasir'], ['grid', 'form'], true)) {
            throw new \RuntimeException('Gaya kasir harus grid atau form.');
        }

        return DB::transaction(function () use ($user, $data, $angka) {
            if (array_key_exists('nama_toko', $data)) {
                $this->setPengaturan('nama_toko', trim((string) $data['nama_toko']));
            }
            if (array_key_exists('gaya_kasir', $data)) {
                $this->setPengaturan('gaya_kasir', (string) $data['gaya_kasir']);
            }
            foreach ($angka as $k => $v) {
                $this->setPengaturan($k, $v);
            }

            $this->catat($user->id_user, 'ubah_pengaturan', 'Pengaturan', json_encode($data));

            return $this->bacaPengaturan();
        });
    }

    // Sama dengan uploadLogo di Kode.gs. File disimpan dulu di luar transaksi, lalu URL-nya ditulis.
    public function uploadLogo(Request $request, string $base64, string $mime): array
    {
        $user = $this->wajibRole(['admin']);

        $url = $this->simpanGambar($base64, $mime, 'logo', 'logo');

        return DB::transaction(function () use ($user, $url) {
            $this->setPengaturan('logo_url', $url);
            $this->catat($user->id_user, 'ubah_logo', 'Pengaturan', $url);

            return $this->bacaPengaturan();
        });
    }

    private function setPengaturan(string $kunci, string $nilai): void
    {
        DB::table('pengaturan')->updateOrInsert(['kunci' => $kunci], ['nilai' => $nilai]);
    }

    // Nilai default sama dengan fallback di bacaPengaturan_ (Kode.gs)
    private function bacaPengaturan(): array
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
