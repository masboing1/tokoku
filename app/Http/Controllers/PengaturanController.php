<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PengaturanController extends Controller
{
    // Batas nilai angka: [minimum, maksimum]. Sama dengan PENGATURAN_ANGKA di Kode.gs
    private const ANGKA = [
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
        $teksIdentitas = [];

        foreach (['alamat_toko', 'telepon_toko'] as $kunci) {
            if (! array_key_exists($kunci, $data)) {
                continue;
            }

            $nilai = trim((string) $data[$kunci]);

            if (mb_strlen($nilai) > 255) {
                throw new \RuntimeException(
                    ucfirst(str_replace('_', ' ', $kunci)).' maksimal 255 karakter.'
                );
            }

            $teksIdentitas[$kunci] = $nilai;
        }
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

        $ukuranStruk = null;
        if (array_key_exists('ukuran_struk_mm', $data)) {
            if (! in_array($data['ukuran_struk_mm'], [58, 80, '58', '80'], true)) {
                throw new \RuntimeException('Ukuran struk harus 58 mm atau 80 mm.');
            }
            $ukuranStruk = (string) $data['ukuran_struk_mm'];
        }

        return DB::transaction(function () use ($user, $data, $teksIdentitas, $angka, $ukuranStruk) {
            if (array_key_exists('nama_toko', $data)) {
                $this->setPengaturan('nama_toko', trim((string) $data['nama_toko']));
            }
            foreach ($teksIdentitas as $kunci => $nilai) {
                $this->setPengaturan($kunci, $nilai);
            }
            if (array_key_exists('gaya_kasir', $data)) {
                $this->setPengaturan('gaya_kasir', (string) $data['gaya_kasir']);
            }
            if ($ukuranStruk !== null) {
                $this->setPengaturan('ukuran_struk_mm', $ukuranStruk);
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

        $path = $this->simpanGambar($base64, $mime, 'logo', 'logo');

        return DB::transaction(function () use ($user, $path) {
            $this->setPengaturan('logo_url', $path);
            $this->catat($user->id_user, 'ubah_logo', 'Pengaturan', $path);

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
        $ukuranStruk = in_array($p['ukuran_struk_mm'] ?? null, ['58', '80'], true)
            ? (int) $p['ukuran_struk_mm']
            : 80;

        return [
            'nama_toko' => ($p['nama_toko'] ?? '') ?: 'Tokoku',
            'logo_url' => $this->urlGambarPublik((string) ($p['logo_url'] ?? '')),
            'alamat_toko' => (string) ($p['alamat_toko'] ?? ''),
            'telepon_toko' => (string) ($p['telepon_toko'] ?? ''),
            'gaya_kasir' => ($p['gaya_kasir'] ?? 'form') === 'grid' ? 'grid' : 'form',
            'ukuran_struk_mm' => $ukuranStruk,
            'peringatan_hari' => $angka('peringatan_kedaluwarsa_hari', 7),
            'poin_per_rupiah' => $angka('poin_per_rupiah', 10000),
            'poin_minimal' => $angka('poin_minimal_tukar', 100),
            'nilai_poin' => $angka('nilai_rupiah_per_poin', 100),
            'selisih_maks' => $angka('selisih_opname_maks_unit', 10),
        ];
    }
}
