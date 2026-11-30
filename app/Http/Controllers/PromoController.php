<?php

namespace App\Http\Controllers;

use App\Support\Promo;
use App\Support\Waktu;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PromoController extends Controller
{
    // Sama dengan listPromo di Kode.gs
    public function listPromo(Request $request): array
    {
        $this->wajibRole(['admin']);

        $produk = DB::table('produk')->pluck('nama', 'id_produk');

        return DB::table('promo')->orderByDesc('mulai')->get()
            ->map(function ($p) use ($produk) {
                $namaTarget = $p->cakupan === 'produk'
                    ? $produk->get($p->target, '-')
                    : (string) $p->target;

                return [
                    'id_promo' => $p->id_promo,
                    'kode' => (string) $p->kode,
                    'nama' => (string) $p->nama,
                    'jenis' => $p->jenis,
                    'nilai' => (float) $p->nilai,
                    'mulai' => (string) $p->mulai,
                    'selesai' => (string) $p->selesai,
                    'min_belanja' => (int) $p->min_belanja,
                    'cakupan' => $p->cakupan,
                    'target' => (string) $p->target,
                    'target_nama' => (string) $namaTarget,
                    'status' => $p->status,
                    'status_tampil' => Promo::status($p),
                ];
            })
            ->values()
            ->all();
    }

    // Sama dengan simpanPromo di Kode.gs
    public function simpanPromo(Request $request, array $d): string
    {
        $user = $this->wajibRole(['admin']);

        $kode = strtoupper(preg_replace('/\s+/', '', (string) ($d['kode'] ?? '')));
        $nama = trim((string) ($d['nama'] ?? ''));
        $jenis = ($d['jenis'] ?? '') === 'nominal' ? 'nominal' : 'persen';
        $nilai = (float) ($d['nilai'] ?? 0);
        $cakupan = in_array($d['cakupan'] ?? '', ['struk', 'produk', 'kategori'], true) ? $d['cakupan'] : 'struk';
        $target = $cakupan === 'struk' ? '' : trim((string) ($d['target'] ?? ''));
        $mulai = Waktu::valid($d['mulai'] ?? null);
        $selesai = Waktu::valid($d['selesai'] ?? null);
        $minBelanja = (int) round((float) ($d['min_belanja'] ?? 0));
        $status = ($d['status'] ?? '') === 'nonaktif' ? 'nonaktif' : 'aktif';
        $idPromo = (string) ($d['id_promo'] ?? '');

        if ($kode === '') {
            throw new \RuntimeException('Kode promo wajib diisi.');
        }
        if ($nama === '') {
            throw new \RuntimeException('Nama promo wajib diisi.');
        }
        if ($jenis === 'persen' && ($nilai <= 0 || $nilai > 100)) {
            throw new \RuntimeException('Potongan persen harus antara 1 dan 100.');
        }
        if ($jenis === 'nominal' && $nilai <= 0) {
            throw new \RuntimeException('Potongan nominal harus lebih dari 0.');
        }
        if (! $mulai || ! $selesai || $mulai > $selesai) {
            throw new \RuntimeException('Periode promo tidak valid.');
        }
        if ($cakupan !== 'struk' && $target === '') {
            throw new \RuntimeException('Pilih produk atau kategori sasaran promo.');
        }
        if ($cakupan === 'produk' && ! DB::table('produk')->where('id_produk', $target)->exists()) {
            throw new \RuntimeException('Produk sasaran tidak ditemukan.');
        }
        if ($cakupan === 'kategori' && ! DB::table('kategori')->where('nama', $target)->exists()) {
            throw new \RuntimeException('Kategori sasaran tidak ditemukan.');
        }

        $isi = [
            'kode' => $kode,
            'nama' => $nama,
            'jenis' => $jenis,
            'nilai' => $nilai,
            'mulai' => $mulai,
            'selesai' => $selesai,
            'min_belanja' => $minBelanja,
            'cakupan' => $cakupan,
            'target' => $target,
            'status' => $status,
        ];

        return DB::transaction(function () use ($user, $idPromo, $kode, $isi) {
            $dipakai = DB::table('promo')
                ->whereRaw('UPPER(kode) = ?', [$kode])
                ->when($idPromo !== '', fn ($q) => $q->where('id_promo', '!=', $idPromo))
                ->exists();
            if ($dipakai) {
                throw new \RuntimeException('Kode promo sudah dipakai.');
            }

            if ($idPromo !== '') {
                $ada = DB::table('promo')->where('id_promo', $idPromo)->lockForUpdate()->exists();
                if (! $ada) {
                    throw new \RuntimeException('Promo tidak ditemukan.');
                }

                DB::table('promo')->where('id_promo', $idPromo)->update($isi + ['updated_at' => now()]);
                $this->catat($user->id_user, 'ubah_promo', 'Promo', $kode);

                return $idPromo;
            }

            $id = 'PR'.strtolower(Str::random(8));
            DB::table('promo')->insert($isi + ['id_promo' => $id, 'created_at' => now(), 'updated_at' => now()]);
            $this->catat($user->id_user, 'tambah_promo', 'Promo', $kode);

            return $id;
        });
    }

    // Sama dengan cekPromo di Kode.gs. Dipakai kasir untuk menampilkan potongan sebelum bayar.
    public function cekPromo(Request $request, string $kode, array $items): array
    {
        $this->userLogin();

        $p = Promo::berlaku($kode);

        $lines = [];
        foreach ($items as $it) {
            $pr = DB::table('produk')->where('id_produk', (string) ($it['id_produk'] ?? ''))->first();
            if (! $pr) {
                continue;
            }
            $lines[] = [
                'id_produk' => $pr->id_produk,
                'kategori' => (string) $pr->kategori,
                'sub' => (int) round((float) ($it['qty'] ?? 0) * (int) $pr->harga_jual),
            ];
        }

        $subtotal = (int) array_sum(array_column($lines, 'sub'));
        if ($subtotal < (float) $p->min_belanja) {
            throw new \RuntimeException('Minimal belanja Rp'.(int) round((float) $p->min_belanja).' untuk promo ini.');
        }

        $diskon = Promo::hitungDiskon($p, $lines, $subtotal);
        if ($diskon <= 0) {
            throw new \RuntimeException('Promo ini tidak berlaku untuk barang di keranjang.');
        }

        return ['kode' => (string) $p->kode, 'nama' => (string) $p->nama, 'diskon' => $diskon];
    }
}
