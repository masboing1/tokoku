<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SupplierController extends Controller
{
    // Sama dengan listSupplier di Kode.gs
    public function listSupplier(Request $request): array
    {
        return DB::table('supplier')
            ->orderBy('nama')
            ->get(['id_supplier', 'nama', 'kontak', 'alamat', 'status'])
            ->map(fn ($s) => [
                'id_supplier' => $s->id_supplier,
                'nama' => $s->nama,
                'kontak' => (string) $s->kontak,
                'alamat' => (string) $s->alamat,
                'status' => $s->status,
            ])
            ->values()
            ->all();
    }

    // Sama dengan simpanSupplier di Kode.gs
    public function simpanSupplier(Request $request, array $d): string
    {
        $user = $this->wajibRole(['admin']);

        $nama = trim(preg_replace('/\s+/', ' ', (string) ($d['nama'] ?? '')));
        if ($nama === '') {
            throw new \RuntimeException('Nama supplier wajib diisi.');
        }

        $status = ($d['status'] ?? '') === 'nonaktif' ? 'nonaktif' : 'aktif';
        $idSupplier = (string) ($d['id_supplier'] ?? '');

        $isi = [
            'nama' => $nama,
            'kontak' => trim((string) ($d['kontak'] ?? '')),
            'alamat' => trim((string) ($d['alamat'] ?? '')),
            'status' => $status,
            'updated_at' => now(),
        ];

        return DB::transaction(function () use ($user, $nama, $idSupplier, $isi) {
            $duplikat = DB::table('supplier')
                ->whereRaw('LOWER(nama) = ?', [mb_strtolower($nama)])
                ->when($idSupplier !== '', fn ($q) => $q->where('id_supplier', '!=', $idSupplier))
                ->exists();
            if ($duplikat) {
                throw new \RuntimeException('Supplier "'.$nama.'" sudah ada.');
            }

            if ($idSupplier !== '') {
                $ada = DB::table('supplier')->where('id_supplier', $idSupplier)->lockForUpdate()->exists();
                if (! $ada) {
                    throw new \RuntimeException('Supplier tidak ditemukan.');
                }

                DB::table('supplier')->where('id_supplier', $idSupplier)->update($isi);
                $this->catat($user->id_user, 'ubah_supplier', 'Supplier', $idSupplier);

                return $idSupplier;
            }

            $id = 'S'.strtolower(Str::random(8));
            DB::table('supplier')->insert($isi + ['id_supplier' => $id, 'created_at' => now()]);
            $this->catat($user->id_user, 'tambah_supplier', 'Supplier', $id);

            return $id;
        });
    }

    public function hapusSupplier(Request $request, string $idSupplier): bool
    {
        $user = $this->wajibRole(['admin']);

        return DB::transaction(function () use ($user, $idSupplier) {
            $supplier = DB::table('supplier')
                ->where('id_supplier', $idSupplier)
                ->lockForUpdate()
                ->first();

            if (! $supplier) {
                throw new \RuntimeException('Supplier tidak ditemukan.');
            }

            $jumlahPembelian = DB::table('pembelian')
                ->where('id_supplier', $idSupplier)
                ->count();

            if ($jumlahPembelian > 0) {
                throw new \RuntimeException("Supplier memiliki {$jumlahPembelian} riwayat pembelian sehingga tidak dapat dihapus. Nonaktifkan saja untuk menjaga riwayat.");
            }

            DB::table('supplier')->where('id_supplier', $idSupplier)->delete();
            $this->catat($user->id_user, 'hapus_supplier', 'Supplier', $supplier->nama);

            return true;
        });
    }
}
