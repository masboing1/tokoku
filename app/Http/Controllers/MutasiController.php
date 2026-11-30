<?php

namespace App\Http\Controllers;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MutasiController extends Controller
{
    private const JENIS_LABEL = [
        'masuk' => 'Masuk (Pembelian)',
        'keluar_jual' => 'Keluar Jual',
        'retur_masuk' => 'Retur Masuk',
        'retur_keluar' => 'Retur ke Supplier',
        'rusak_kedaluwarsa' => 'Rusak / Kedaluwarsa',
        'penyesuaian' => 'Penyesuaian Opname',
    ];

    // Sama dengan listMutasi di Kode.gs
    public function listMutasi(Request $request, ?string $jenis = null, int $batas = 200): array
    {
        $this->wajibRole(['admin', 'supervisor', 'pemilik']);

        return DB::table('mutasi_stok as m')
            ->leftJoin('produk as p', 'p.id_produk', '=', 'm.id_produk')
            ->leftJoin('users as u', 'u.id_user', '=', 'm.id_user')
            ->when($jenis, fn ($q) => $q->where('m.jenis', $jenis))
            ->orderByDesc('m.waktu')
            ->orderByDesc('m.id_mutasi')
            ->limit(max(1, min($batas, 1000)))
            ->get([
                'm.waktu', 'm.jenis', 'm.qty', 'm.stok_sebelum', 'm.stok_sesudah',
                'm.referensi', 'm.keterangan',
                'p.nama as produk', 'u.nama as petugas',
            ])
            ->map(fn ($m) => [
                'waktu' => Carbon::parse($m->waktu)->format('Y-m-d H:i'),
                'produk' => $m->produk ?? '-',
                'jenis' => $m->jenis,
                'jenis_label' => self::JENIS_LABEL[$m->jenis] ?? $m->jenis,
                'qty' => (float) $m->qty,
                'stok_sebelum' => (float) $m->stok_sebelum,
                'stok_sesudah' => (float) $m->stok_sesudah,
                'referensi' => (string) $m->referensi,
                'petugas' => $m->petugas ?? '-',
                'keterangan' => (string) $m->keterangan,
            ])
            ->values()
            ->all();
    }

    // Sama dengan listBatchAktif di Kode.gs. Urut dari yang paling dekat kedaluwarsa.
    public function listBatchAktif(Request $request, string $idProduk): array
    {
        $this->userLogin();

        return DB::table('batch')
            ->where('id_produk', $idProduk)
            ->where('status', 'aktif')
            ->where('qty_sisa', '>', 0)
            ->orderBy('tanggal_kedaluwarsa')
            ->get(['id_batch', 'tanggal_kedaluwarsa', 'qty_sisa'])
            ->map(fn ($b) => [
                'id_batch' => $b->id_batch,
                'tanggal_kedaluwarsa' => (string) $b->tanggal_kedaluwarsa,
                'qty_sisa' => (float) $b->qty_sisa,
                'sisa_hari' => $this->sisaHari((string) $b->tanggal_kedaluwarsa),
            ])
            ->values()
            ->all();
    }

    // Sama dengan catatRusak di Kode.gs
    public function catatRusak(Request $request, string $idProduk, string $idBatch, float $qty, string $alasan): bool
    {
        $user = $this->wajibRole(['admin', 'supervisor']);

        if (trim($alasan) === '') {
            throw new \RuntimeException('Alasan wajib diisi.');
        }
        if ($qty <= 0) {
            throw new \RuntimeException('Qty tidak valid.');
        }

        return $this->keluarkanStok($user, $idProduk, $idBatch, $qty, trim($alasan), 'rusak_kedaluwarsa', 'catat_rusak', '');
    }

    // Tambahan dari PRD bagian 5.8 (retur ke supplier). Belum ada di Kode.gs.
    public function catatReturKeluar(Request $request, string $idProduk, string $idBatch, float $qty, string $alasan): bool
    {
        $user = $this->wajibRole(['admin', 'supervisor']);

        if (trim($alasan) === '') {
            throw new \RuntimeException('Keterangan retur wajib diisi.');
        }
        if ($qty <= 0) {
            throw new \RuntimeException('Qty tidak valid.');
        }

        return $this->keluarkanStok($user, $idProduk, $idBatch, $qty, trim($alasan), 'retur_keluar', 'catat_retur_keluar', '');
    }

    // Logika bersama untuk rusak/kedaluwarsa dan retur keluar: kurangi stok, kurangi batch, tulis mutasi
    private function keluarkanStok(
        User $user,
        string $idProduk,
        string $idBatch,
        float $q,
        string $alasan,
        string $jenis,
        string $aksi,
        string $referensi
    ): bool {
        return DB::transaction(function () use ($user, $idProduk, $idBatch, $q, $alasan, $jenis, $aksi, $referensi) {
            $p = DB::table('produk')->where('id_produk', $idProduk)->lockForUpdate()->first();
            if (! $p) {
                throw new \RuntimeException('Produk tidak ditemukan.');
            }

            $idBatch = $idBatch !== '' ? $idBatch : null;
            if ((bool) $p->ada_kedaluwarsa && ! $idBatch) {
                throw new \RuntimeException('Pilih batch terlebih dahulu.');
            }

            $b = null;
            if ($idBatch) {
                $b = DB::table('batch')->where('id_batch', $idBatch)->lockForUpdate()->first();
                if (! $b) {
                    throw new \RuntimeException('Batch tidak ditemukan.');
                }
                if ($b->id_produk !== $idProduk) {
                    throw new \RuntimeException('Batch tidak sesuai dengan produk.');
                }
                if ((float) $b->qty_sisa < $q) {
                    throw new \RuntimeException('Qty melebihi sisa batch.');
                }
            }

            $sb = (float) $p->stok;
            if ($sb < $q) {
                throw new \RuntimeException('Qty melebihi stok.');
            }

            $waktu = now();

            DB::table('produk')->where('id_produk', $idProduk)->update([
                'stok' => $sb - $q,
                'updated_by' => $user->username,
                'updated_at' => $waktu,
            ]);

            if ($b) {
                $sisa = (float) $b->qty_sisa - $q;
                DB::table('batch')->where('id_batch', $b->id_batch)->update([
                    'qty_sisa' => $sisa,
                    'status' => $sisa <= 0 ? 'habis' : 'aktif',
                ]);
            }

            DB::table('mutasi_stok')->insert([
                'id_mutasi' => 'M'.strtolower(Str::random(8)),
                'waktu' => $waktu,
                'id_produk' => $idProduk,
                'id_batch' => $idBatch,
                'jenis' => $jenis,
                'qty' => -$q,
                'stok_sebelum' => $sb,
                'stok_sesudah' => $sb - $q,
                'referensi' => $referensi,
                'harga_modal' => (int) $p->harga_modal,
                'id_user' => $user->id_user,
                'keterangan' => $alasan,
            ]);

            $this->catat($user->id_user, $aksi, 'Produk', $idProduk.' | '.$alasan);

            return true;
        });
    }

    // Selisih hari dari hari ini. Positif jika belum kedaluwarsa, sama dengan sisaHari_ di Kode.gs
    private function sisaHari(?string $tgl): ?int
    {
        if (! $tgl) {
            return null;
        }

        return (int) now()->startOfDay()->diffInDays(Carbon::parse($tgl)->startOfDay(), false);
    }
}
