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

    public function hapusPromo(Request $request, string $idPromo): bool
    {
        $user = $this->wajibRole(['admin']);

        return DB::transaction(function () use ($user, $idPromo): bool {
            $promo = DB::table('promo')
                ->where('id_promo', $idPromo)
                ->lockForUpdate()
                ->first();

            if (! $promo) {
                throw new \RuntimeException('Promo tidak ditemukan.');
            }

            DB::table('promo')->where('id_promo', $idPromo)->delete();
            $this->catat($user->id_user, 'hapus_promo', 'Promo', (string) $promo->kode);

            return true;
        });
    }

    // Mengembalikan promo aktif terbaik untuk ditampilkan otomatis di keranjang kasir.
    public function hitungPromoOtomatis(Request $request, array $items): array
    {
        $this->wajibRole(['admin', 'kasir', 'supervisor']);

        $lines = [];
        $idsProduk = array_values(array_unique(array_filter(array_map(
            fn ($item): string => is_array($item) ? (string) ($item['id_produk'] ?? '') : '',
            $items
        ))));
        $produk = DB::table('produk')
            ->whereIn('id_produk', $idsProduk)
            ->get(['id_produk', 'status', 'kategori', 'harga_jual'])
            ->keyBy('id_produk');

        foreach ($items as $it) {
            if (! is_array($it)) {
                continue;
            }

            $pr = $produk->get((string) ($it['id_produk'] ?? ''));
            $qty = (float) ($it['qty'] ?? 0);
            if (! $pr || $pr->status !== 'aktif' || $qty <= 0) {
                continue;
            }

            $lines[] = [
                'id_produk' => (string) $pr->id_produk,
                'kategori' => (string) $pr->kategori,
                'qty' => $qty,
                'sub' => (int) round($qty * (int) $pr->harga_jual),
            ];
        }

        $subtotal = (int) array_sum(array_column($lines, 'sub'));

        return Promo::otomatis($lines, $subtotal) ?? [
            'kode' => '',
            'nama' => '',
            'diskon' => 0,
            'diskon_produk' => 0,
            'diskon_struk' => 0,
            'diskon_per_produk' => [],
            'promo_produk' => null,
            'promo_struk' => null,
        ];
    }
}
