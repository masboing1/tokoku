<?php

namespace App\Http\Controllers;

use App\Models\Produk;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProdukController extends Controller
{
    // Sama dengan listProduk di Kode.gs
    public function listProduk(Request $request): array
    {
        $terdekat = $this->kedaluwarsaTerdekat();

        return Produk::orderBy('nama')->get()
            ->map(fn ($p) => $this->formatProduk($p, $terdekat[$p->id_produk] ?? null))
            ->all();
    }

    // Hanya produk aktif, untuk layar kasir (sama dengan listProdukKasir)
    public function listProdukKasir(Request $request): array
    {
        $terdekat = $this->kedaluwarsaTerdekat();

        return Produk::where('status', 'aktif')->orderBy('nama')->get()
            ->map(fn ($p) => $this->formatProduk($p, $terdekat[$p->id_produk] ?? null))
            ->all();
    }

    // Sama dengan cariProduk di Kode.gs: barcode persis selalu di urutan pertama
    public function cariProduk(Request $request, ?string $q): array
    {
        $q = strtolower(trim((string) $q));
        if ($q === '') {
            return [];
        }

        $terdekat = $this->kedaluwarsaTerdekat();

        $hasil = Produk::where('status', 'aktif')
            ->where(function ($x) use ($q) {
                $x->whereRaw('LOWER(barcode) LIKE ?', ["%{$q}%"])
                    ->orWhereRaw('LOWER(nama) LIKE ?', ["%{$q}%"]);
            })
            ->limit(50)
            ->get()
            ->sortByDesc(fn ($p) => strtolower($p->barcode) === $q)
            ->values()
            ->take(20);

        return $hasil
            ->map(fn ($p) => $this->formatProduk($p, $terdekat[$p->id_produk] ?? null))
            ->all();
    }

    // Sama dengan simpanProduk di Kode.gs
    public function simpanProduk(Request $request, array $d): string
    {
        $user = $this->wajibRole(['admin', 'supervisor']);

        $nama = trim((string) ($d['nama'] ?? ''));
        if ($nama === '') {
            throw new \RuntimeException('Nama produk wajib diisi.');
        }

        $status = $d['status'] ?? 'draft';
        if (! in_array($status, ['draft', 'aktif', 'nonaktif'], true)) {
            throw new \RuntimeException('Status produk tidak valid.');
        }

        $hargaJual = (int) ($d['harga_jual'] ?? 0);
        if ($status === 'aktif' && $hargaJual <= 0) {
            throw new \RuntimeException('Harga jual wajib diisi sebelum produk diaktifkan.');
        }

        $kategori = (string) ($d['kategori'] ?? '');
        if ($kategori !== '' && ! DB::table('kategori')->where('nama', $kategori)->exists()) {
            throw new \RuntimeException('Kategori tidak terdaftar.');
        }

        return DB::transaction(function () use ($user, $d, $nama, $status, $hargaJual, $kategori) {
            $idProduk = (string) ($d['id_produk'] ?? '');
            $ada = $idProduk !== '' ? Produk::lockForUpdate()->find($idProduk) : null;

            if ($idProduk !== '' && ! $ada) {
                throw new \RuntimeException('Produk tidak ditemukan.');
            }

            $barcodeInput = trim((string) ($d['barcode'] ?? ''));
            $barcode = $barcodeInput !== ''
                ? $barcodeInput
                : ($ada ? $ada->barcode : $this->kodeInternal());

            $dipakai = Produk::where('barcode', $barcode)
                ->when($ada, fn ($q) => $q->where('id_produk', '!=', $ada->id_produk))
                ->exists();
            if ($dipakai) {
                throw new \RuntimeException('Barcode sudah dipakai produk lain.');
            }

            $isi = [
                'barcode' => $barcode,
                'jenis_kode' => $barcodeInput !== '' ? 'pabrik' : ($ada ? $ada->jenis_kode : 'internal'),
                'nama' => $nama,
                'kategori' => $kategori,
                'satuan' => $d['satuan'] ?? 'pcs',
                'ada_kedaluwarsa' => ! empty($d['ada_kedaluwarsa']),
                'harga_jual' => $hargaJual,
                'stok_minimum' => (float) ($d['stok_minimum'] ?? 0),
                'status' => $status,
                'updated_by' => $user->username,
            ];

            if ($ada) {
                $ada->update($isi);
                $this->catat($user->id_user, 'ubah_produk', 'Produk', $ada->id_produk);

                return $ada->id_produk;
            }

            $id = 'P' . strtolower(Str::random(8));
            Produk::create($isi + [
                'id_produk' => $id,
                'harga_modal' => 0,
                'stok' => 0,
                'created_by' => $user->username,
            ]);
            $this->catat($user->id_user, 'tambah_produk', 'Produk', $id);

            return $id;
        });
    }

    public function hapusProduk(Request $request, string $idProduk): bool
    {
        $user = $this->wajibRole(['admin']);

        return DB::transaction(function () use ($user, $idProduk) {
            $produk = DB::table('produk')
                ->where('id_produk', $idProduk)
                ->lockForUpdate()
                ->first();

            if (! $produk) {
                throw new \RuntimeException('Produk tidak ditemukan.');
            }

            $referensi = [
                'batch' => DB::table('batch')->where('id_produk', $idProduk)->count(),
                'detail transaksi' => DB::table('detail_transaksi')->where('id_produk', $idProduk)->count(),
                'mutasi stok' => DB::table('mutasi_stok')->where('id_produk', $idProduk)->count(),
                'detail opname' => DB::table('opname_detail')->where('id_produk', $idProduk)->count(),
                'detail pembelian' => DB::table('pembelian_detail')->where('id_produk', $idProduk)->count(),
                'promo' => DB::table('promo')
                    ->where('cakupan', 'produk')
                    ->where('target', $idProduk)
                    ->count(),
            ];
            $digunakan = array_keys(array_filter($referensi));

            if ($digunakan !== []) {
                throw new \RuntimeException(
                    'Produk masih digunakan pada '.implode(', ', $digunakan).'. Ubah status produk menjadi nonaktif untuk menyembunyikannya.'
                );
            }

            DB::table('produk')->where('id_produk', $idProduk)->delete();
            $this->catat($user->id_user, 'hapus_produk', 'Produk', $produk->nama);

            return true;
        });
    }

    // Kode internal berurutan: TK-0001, TK-0002, dst. Sama dengan kodeInternal_ di Kode.gs
    private function kodeInternal(): string
    {
        $max = 0;
        Produk::where('barcode', 'like', 'TK-%')->pluck('barcode')->each(function ($b) use (&$max) {
            if (preg_match('/^TK-(\d+)$/', (string) $b, $m)) {
                $max = max($max, (int) $m[1]);
            }
        });

        return 'TK-' . str_pad((string) ($max + 1), 4, '0', STR_PAD_LEFT);
    }

    // Tanggal kedaluwarsa terdekat per produk, hanya dari batch yang masih punya stok
    private function kedaluwarsaTerdekat(): array
    {
        return DB::table('batch')
            ->where('status', 'aktif')
            ->where('qty_sisa', '>', 0)
            ->whereNotNull('tanggal_kedaluwarsa')
            ->groupBy('id_produk')
            ->selectRaw('id_produk, MIN(tanggal_kedaluwarsa) as tgl')
            ->pluck('tgl', 'id_produk')
            ->all();
    }

    // Bentuk data yang dibaca Index.html. Sama dengan publikProduk_ di Kode.gs
    private function formatProduk(Produk $p, ?string $terdekat): array
    {
        $tgl = $terdekat ? Carbon::parse($terdekat)->toDateString() : '';

        return [
            'id_produk' => $p->id_produk,
            'barcode' => (string) $p->barcode,
            'jenis_kode' => $p->jenis_kode,
            'nama' => $p->nama,
            'kategori' => (string) $p->kategori,
            'satuan' => $p->satuan,
            'ada_kedaluwarsa' => (bool) $p->ada_kedaluwarsa,
            'harga_jual' => (int) $p->harga_jual,
            'harga_modal' => (int) $p->harga_modal,
            'stok' => (float) $p->stok,
            'stok_minimum' => (float) $p->stok_minimum,
            'status' => $p->status,
            'kedaluwarsa_terdekat' => $tgl,
            'sisa_hari' => $tgl
                ? (int) now()->startOfDay()->diffInDays(Carbon::parse($tgl)->startOfDay(), false)
                : null,
        ];
    }
}
