<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class KategoriController extends Controller
{
    // Sama dengan listKategori di Kode.gs
    public function listKategori(): array
    {
        $jumlah = DB::table('produk')
            ->select('kategori', DB::raw('COUNT(*) as n'))
            ->groupBy('kategori')
            ->pluck('n', 'kategori');
        $jumlahPromo = DB::table('promo')
            ->where('cakupan', 'kategori')
            ->select('target', DB::raw('COUNT(*) as n'))
            ->groupBy('target')
            ->pluck('n', 'target');

        return DB::table('kategori')
            ->orderBy('nama')
            ->get()
            ->map(fn ($k) => [
                'id_kategori' => $k->id_kategori,
                'nama' => $k->nama,
                'keterangan' => (string) $k->keterangan,
                'status' => $k->status,
                'jumlah_produk' => (int) ($jumlah[$k->nama] ?? 0),
                'jumlah_promo' => (int) ($jumlahPromo[$k->nama] ?? 0),
            ])
            ->values()
            ->all();
    }

    // Sama dengan simpanKategori di Kode.gs
    public function simpanKategori(Request $request, array $d): string
    {
        $user = $this->wajibRole(['admin', 'supervisor']);

        $nama = trim(preg_replace('/\s+/', ' ', (string) ($d['nama'] ?? '')));
        if ($nama === '') {
            throw new \RuntimeException('Nama kategori wajib diisi.');
        }
        if (mb_strlen($nama) > 40) {
            throw new \RuntimeException('Nama kategori maksimal 40 karakter.');
        }

        $status = ($d['status'] ?? '') === 'nonaktif' ? 'nonaktif' : 'aktif';
        $keterangan = (string) ($d['keterangan'] ?? '');
        $idKategori = (string) ($d['id_kategori'] ?? '');

        return DB::transaction(function () use ($user, $nama, $status, $keterangan, $idKategori) {
            $duplikat = DB::table('kategori')
                ->whereRaw('LOWER(nama) = ?', [mb_strtolower($nama)])
                ->when($idKategori !== '', fn ($q) => $q->where('id_kategori', '!=', $idKategori))
                ->exists();
            if ($duplikat) {
                throw new \RuntimeException('Kategori "'.$nama.'" sudah ada.');
            }

            if ($idKategori !== '') {
                $lama = DB::table('kategori')->where('id_kategori', $idKategori)->lockForUpdate()->first();
                if (! $lama) {
                    throw new \RuntimeException('Kategori tidak ditemukan.');
                }

                DB::table('kategori')->where('id_kategori', $idKategori)->update([
                    'nama' => $nama,
                    'keterangan' => $keterangan,
                    'status' => $status,
                    'updated_at' => now(),
                ]);

                // Ikuti perubahan nama di produk dan promo yang memakai kategori ini
                if ($lama->nama !== $nama) {
                    DB::table('produk')->where('kategori', $lama->nama)->update([
                        'kategori' => $nama,
                        'updated_by' => $user->username,
                        'updated_at' => now(),
                    ]);
                    DB::table('promo')
                        ->where('cakupan', 'kategori')
                        ->where('target', $lama->nama)
                        ->update(['target' => $nama, 'updated_at' => now()]);
                }

                $this->catat($user->id_user, 'ubah_kategori', 'Kategori', $idKategori);

                return $idKategori;
            }

            $id = 'K'.strtolower(Str::random(8));
            DB::table('kategori')->insert([
                'id_kategori' => $id,
                'nama' => $nama,
                'keterangan' => $keterangan,
                'status' => $status,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $this->catat($user->id_user, 'tambah_kategori', 'Kategori', $id);

            return $id;
        });
    }

    // Sama dengan hapusKategori di Kode.gs. Kategori yang dipakai produk atau promo tidak boleh dihapus.
    public function hapusKategori(Request $request, string $idKategori): bool
    {
        $user = $this->wajibRole(['admin']);

        return DB::transaction(function () use ($user, $idKategori) {
            $k = DB::table('kategori')->where('id_kategori', $idKategori)->lockForUpdate()->first();
            if (! $k) {
                throw new \RuntimeException('Kategori tidak ditemukan.');
            }

            $jumlahProduk = DB::table('produk')->where('kategori', $k->nama)->count();
            $jumlahPromo = DB::table('promo')
                ->where('cakupan', 'kategori')
                ->where('target', $k->nama)
                ->count();

            if ($jumlahProduk > 0 || $jumlahPromo > 0) {
                $referensi = [];
                if ($jumlahProduk > 0) {
                    $referensi[] = "{$jumlahProduk} produk";
                }
                if ($jumlahPromo > 0) {
                    $referensi[] = "{$jumlahPromo} promo";
                }

                throw new \RuntimeException(
                    'Kategori masih dipakai '.implode(' dan ', $referensi).'. Nonaktifkan saja, atau pindahkan data terkait terlebih dahulu.'
                );
            }

            DB::table('kategori')->where('id_kategori', $idKategori)->delete();
            $this->catat($user->id_user, 'hapus_kategori', 'Kategori', $k->nama);

            return true;
        });
    }
}
