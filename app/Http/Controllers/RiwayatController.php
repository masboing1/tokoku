<?php

namespace App\Http\Controllers;

use App\Support\Waktu;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RiwayatController extends Controller
{
    // Sama dengan listRiwayat di Kode.gs. Kasir hanya melihat miliknya sendiri hari ini.
    public function listRiwayat(Request $request, array $f = []): array
    {
        $s = $this->wajibRole(['admin', 'kasir', 'supervisor']);

        $hari = now()->toDateString();
        $dari = Waktu::valid($f['dari'] ?? null) ?? $hari;
        $sampai = Waktu::valid($f['sampai'] ?? null) ?? $hari;
        $kasir = (string) ($f['kasir'] ?? '');

        if ($s->role === 'kasir') {
            $dari = $hari;
            $sampai = $hari;
            $kasir = $s->id_user;
        }
        if ($dari > $sampai) {
            throw new \RuntimeException('Tanggal awal tidak boleh setelah tanggal akhir.');
        }

        $q = DB::table('transaksi as t')
            ->leftJoin('users as u', 'u.id_user', '=', 't.id_user')
            ->leftJoin('pelanggan as p', 'p.id_pelanggan', '=', 't.id_pelanggan')
            ->whereBetween('t.waktu', [$dari.' 00:00:00', $sampai.' 23:59:59']);

        if ($kasir !== '') {
            $q->where('t.id_user', $kasir);
        }
        if (! empty($f['metode'])) {
            $q->where('t.metode', $f['metode']);
        }
        if (! empty($f['status'])) {
            $q->where('t.status', $f['status']);
        }

        return $q->orderByDesc('t.waktu')
            ->limit(300)
            ->get([
                't.no_struk', 't.waktu', 't.total', 't.metode', 't.status', 't.alasan_void',
                'u.nama as kasir', 'p.nama as pelanggan',
            ])
            ->map(fn ($r) => [
                'no_struk' => (string) $r->no_struk,
                'waktu' => Carbon::parse($r->waktu)->format('Y-m-d H:i'),
                'kasir' => $r->kasir ?? '-',
                'pelanggan' => $r->pelanggan ?? '',
                'total' => (int) $r->total,
                'metode' => (string) $r->metode,
                'status' => $r->status,
                'alasan_void' => (string) $r->alasan_void,
            ])
            ->values()
            ->all();
    }

    // Sama dengan listUserTransaksi di Kode.gs
    public function listUserTransaksi(Request $request): array
    {
        $this->wajibRole(['admin', 'supervisor']);

        return DB::table('users')
            ->orderBy('nama')
            ->get(['id_user', 'nama'])
            ->map(fn ($u) => ['id_user' => $u->id_user, 'nama' => $u->nama])
            ->values()
            ->all();
    }

    // Sama dengan getDetailTransaksi di Kode.gs
    public function getDetailTransaksi(Request $request, string $noStruk): array
    {
        $s = $this->wajibRole(['admin', 'kasir', 'supervisor']);

        $t = DB::table('transaksi')->where('no_struk', $noStruk)->first();
        if (! $t) {
            throw new \RuntimeException('Struk tidak ditemukan.');
        }

        if ($s->role === 'kasir'
            && ($t->id_user !== $s->id_user || Carbon::parse($t->waktu)->toDateString() !== now()->toDateString())) {
            throw new \RuntimeException('Akses ditolak untuk struk ini.');
        }

        $kasir = DB::table('users')->where('id_user', $t->id_user)->value('nama') ?? '-';
        $pelanggan = $t->id_pelanggan
            ? DB::table('pelanggan')->where('id_pelanggan', $t->id_pelanggan)->value('nama')
            : null;

        $items = DB::table('detail_transaksi as d')
            ->leftJoin('produk as p', 'p.id_produk', '=', 'd.id_produk')
            ->where('d.no_struk', $noStruk)
            ->orderBy('d.id')
            ->get(['p.nama', 'p.satuan', 'd.qty', 'd.harga_jual', 'd.subtotal'])
            ->map(fn ($x) => [
                'nama' => $x->nama ?? '-',
                'satuan' => (string) $x->satuan,
                'qty' => (float) $x->qty,
                'harga_jual' => (int) $x->harga_jual,
                'harga_promo' => (float) $x->qty > 0
                    ? (int) round((int) $x->subtotal / (float) $x->qty)
                    : (int) $x->harga_jual,
                'diskon_item' => max(0, (int) round((float) $x->qty * (int) $x->harga_jual) - (int) $x->subtotal),
                'subtotal' => (int) $x->subtotal,
            ])
            ->values()
            ->all();

        return [
            'no_struk' => (string) $t->no_struk,
            'waktu' => Carbon::parse($t->waktu)->format('Y-m-d H:i'),
            'kasir' => (string) $kasir,
            'pelanggan' => (string) ($pelanggan ?? ''),
            'items' => $items,
            'subtotal' => (int) $t->subtotal,
            'diskon' => (int) $t->diskon,
            'diskon_promo' => (int) $t->diskon_promo,
            'kode_promo' => implode('+', array_filter([
                $t->kode_promo,
                $t->kode_promo_struk,
            ])),
            'poin_potongan' => (int) $t->poin_potongan,
            'total' => (int) $t->total,
            'bayar' => (int) $t->bayar,
            'kembali' => (int) $t->kembali,
            'metode' => (string) $t->metode,
            'poin_didapat' => (int) $t->poin_didapat,
            'poin_dipakai' => (int) $t->poin_dipakai,
            'status' => $t->status,
            'alasan_void' => (string) $t->alasan_void,
            'void_oleh' => (string) $t->void_oleh,
        ];
    }

    // Sama dengan getRingkasanPenjualan di Kode.gs. Hanya angka agregat, tanpa rincian struk.
    public function getRingkasanPenjualan(Request $request, string $dari, string $sampai): array
    {
        $this->wajibRole(['pemilik', 'admin', 'supervisor']);

        $dari = Waktu::valid($dari);
        $sampai = Waktu::valid($sampai);
        if (! $dari || ! $sampai || $dari > $sampai) {
            throw new \RuntimeException('Rentang tanggal tidak valid.');
        }

        $rows = DB::table('transaksi')
            ->whereBetween('waktu', [$dari.' 00:00:00', $sampai.' 23:59:59'])
            ->get(['status', 'metode', 'total']);

        $selesai = $rows->where('status', 'selesai');
        $batal = $rows->where('status', 'void');

        $metode = [];
        foreach ($selesai as $t) {
            $m = $t->metode ?: '-';
            $metode[$m] ??= ['jumlah' => 0, 'total' => 0];
            $metode[$m]['jumlah']++;
            $metode[$m]['total'] += (int) $t->total;
        }

        return [
            'dari' => $dari,
            'sampai' => $sampai,
            'jumlah_transaksi' => $selesai->count(),
            'omzet' => (int) $selesai->sum('total'),
            'jumlah_void' => $batal->count(),
            'nilai_void' => (int) $batal->sum('total'),
            'metode' => (object) $metode,
        ];
    }

    // Sama dengan voidTransaksi di Kode.gs. Hanya supervisor. Stok, batch, dan poin dikembalikan.
    public function voidTransaksi(Request $request, string $noStruk, string $alasan): bool
    {
        $s = $this->wajibRole(['supervisor']);

        if (trim($alasan) === '') {
            throw new \RuntimeException('Alasan pembatalan wajib diisi.');
        }

        return DB::transaction(function () use ($s, $noStruk, $alasan) {
            $t = DB::table('transaksi')->where('no_struk', $noStruk)->lockForUpdate()->first();
            if (! $t) {
                throw new \RuntimeException('Struk tidak ditemukan.');
            }
            if ($t->status !== 'selesai') {
                throw new \RuntimeException('Struk ini sudah dibatalkan.');
            }

            $detail = DB::table('detail_transaksi')->where('no_struk', $noStruk)->orderBy('id')->get();
            $waktu = now();

            foreach ($detail as $dt) {
                $q = (float) $dt->qty;

                $p = DB::table('produk')->where('id_produk', $dt->id_produk)->lockForUpdate()->first();
                if (! $p) {
                    continue;
                }

                $sb = (float) $p->stok;
                $sa = $sb + $q;

                DB::table('produk')->where('id_produk', $p->id_produk)->update([
                    'stok' => $sa,
                    'updated_by' => $s->username,
                    'updated_at' => $waktu,
                ]);

                if ($dt->id_batch) {
                    $b = DB::table('batch')->where('id_batch', $dt->id_batch)->lockForUpdate()->first();
                    if ($b) {
                        DB::table('batch')->where('id_batch', $b->id_batch)->update([
                            'qty_sisa' => (float) $b->qty_sisa + $q,
                            'status' => 'aktif',
                        ]);
                    }
                }

                DB::table('mutasi_stok')->insert([
                    'id_mutasi' => 'M'.strtolower(Str::random(8)),
                    'waktu' => $waktu,
                    'id_produk' => $p->id_produk,
                    'id_batch' => $dt->id_batch,
                    'jenis' => 'retur_masuk',
                    'qty' => $q,
                    'stok_sebelum' => $sb,
                    'stok_sesudah' => $sa,
                    'referensi' => $noStruk,
                    'harga_modal' => (int) $dt->harga_modal,
                    'id_user' => $s->id_user,
                    'keterangan' => 'Void: '.$alasan,
                ]);
            }

            if ($t->id_pelanggan) {
                $pr = DB::table('pelanggan')->where('id_pelanggan', $t->id_pelanggan)->lockForUpdate()->first();
                if ($pr) {
                    DB::table('pelanggan')->where('id_pelanggan', $pr->id_pelanggan)->update([
                        'poin' => max(0, (int) $pr->poin + (int) $t->poin_dipakai - (int) $t->poin_didapat),
                        'total_belanja' => max(0, (int) $pr->total_belanja - (int) $t->total),
                        'updated_at' => $waktu,
                    ]);
                }
            }

            DB::table('transaksi')->where('no_struk', $noStruk)->update([
                'status' => 'void',
                'alasan_void' => $alasan,
                'void_oleh' => $s->username,
                'updated_at' => $waktu,
            ]);

            $this->catat($s->id_user, 'void_transaksi', 'Transaksi', $noStruk.' | '.$alasan);

            return true;
        });
    }
}
