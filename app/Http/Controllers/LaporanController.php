<?php

namespace App\Http\Controllers;

use App\Support\Pengaturan;
use App\Support\Waktu;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LaporanController extends Controller
{
    // Sama dengan getLaporanBarang di Kode.gs
    public function getLaporanBarang(Request $request): array
    {
        $this->userLogin();

        $terdekatPerProduk = DB::table('batch')
            ->where('status', 'aktif')
            ->where('qty_sisa', '>', 0)
            ->whereNotNull('tanggal_kedaluwarsa')
            ->groupBy('id_produk')
            ->selectRaw('id_produk, MIN(tanggal_kedaluwarsa) as tgl')
            ->pluck('tgl', 'id_produk');

        $rows = DB::table('produk')->orderBy('nama')->get()->map(function ($p) use ($terdekatPerProduk) {
            $tgl = $terdekatPerProduk->get($p->id_produk);
            $stok = (float) $p->stok;
            $modal = (float) $p->harga_modal;

            return [
                'id_produk' => $p->id_produk,
                'barcode' => (string) $p->barcode,
                'nama' => $p->nama,
                'kategori' => (string) $p->kategori,
                'satuan' => $p->satuan,
                'ada_kedaluwarsa' => (bool) $p->ada_kedaluwarsa,
                'harga_jual' => (int) $p->harga_jual,
                'harga_modal' => (int) $p->harga_modal,
                'stok' => $stok,
                'stok_minimum' => (float) $p->stok_minimum,
                'status' => $p->status,
                'kedaluwarsa_terdekat' => $tgl ? (string) $tgl : '',
                'sisa_hari' => Waktu::sisaHari($tgl ? (string) $tgl : null),
                'nilai' => (int) round($stok * $modal),
                'menipis' => $stok < (float) $p->stok_minimum,
            ];
        })->values()->all();

        $batchDekat = DB::table('batch as b')
            ->join('produk as p', 'p.id_produk', '=', 'b.id_produk')
            ->where('b.status', 'aktif')
            ->where('b.qty_sisa', '>', 0)
            ->get(['b.id_batch', 'p.nama', 'b.qty_sisa', 'b.tanggal_kedaluwarsa'])
            ->map(fn ($b) => [
                'id_batch' => $b->id_batch,
                'produk' => $b->nama,
                'qty' => (float) $b->qty_sisa,
                'tanggal_kedaluwarsa' => (string) $b->tanggal_kedaluwarsa,
                'sisa_hari' => Waktu::sisaHari((string) $b->tanggal_kedaluwarsa),
            ])
            ->filter(fn ($x) => $x['sisa_hari'] !== null && $x['sisa_hari'] <= 14)
            ->sortBy('sisa_hari')
            ->values()
            ->all();

        return [
            'produk' => $rows,
            'nilai_persediaan' => array_sum(array_column($rows, 'nilai')),
            'menipis' => count(array_filter($rows, fn ($r) => $r['menipis'])),
            'batch_dekat' => $batchDekat,
            'peringatan_hari' => Pengaturan::baca()['peringatan_hari'],
        ];
    }

    // Sama dengan getLabaRugi di Kode.gs.
    // Harga modal yang dipakai adalah harga modal saat transaksi terjadi (disimpan di detail_transaksi).
    public function getLabaRugi(Request $request, string $dari, string $sampai): array
    {
        $this->userLogin();

        $dari = Waktu::valid($dari);
        $sampai = Waktu::valid($sampai);
        if (! $dari || ! $sampai || $dari > $sampai) {
            throw new \RuntimeException('Rentang tanggal tidak valid.');
        }

        $rentangWaktu = [$dari.' 00:00:00', $sampai.' 23:59:59'];

        $trx = DB::table('transaksi')->where('status', 'selesai')->whereBetween('waktu', $rentangWaktu);
        $omzet = (int) (clone $trx)->sum('total');
        $jumlahTransaksi = (int) (clone $trx)->count();

        $hpp = (int) round((float) DB::table('detail_transaksi as d')
            ->join('transaksi as t', 't.no_struk', '=', 'd.no_struk')
            ->where('t.status', 'selesai')
            ->whereBetween('t.waktu', $rentangWaktu)
            ->selectRaw('COALESCE(SUM(d.qty * d.harga_modal), 0) as hpp')
            ->value('hpp'));

        $labaKotor = $omzet - $hpp;

        $operasional = (int) DB::table('biaya')
            ->where('kategori', 'operasional')
            ->whereBetween('tanggal', [$dari, $sampai])
            ->sum('nominal');

        $rusak = (int) round((float) DB::table('mutasi_stok')
            ->where('jenis', 'rusak_kedaluwarsa')
            ->whereBetween('waktu', $rentangWaktu)
            ->selectRaw('COALESCE(SUM(ABS(qty) * harga_modal), 0) as rugi')
            ->value('rugi'));

        $kerugianBiaya = (int) DB::table('biaya')
            ->where('kategori', 'kerugian_barang')
            ->whereBetween('tanggal', [$dari, $sampai])
            ->sum('nominal');

        $kerugian = $rusak + $kerugianBiaya;

        return [
            'dari' => $dari,
            'sampai' => $sampai,
            'omzet' => $omzet,
            'hpp' => $hpp,
            'laba_kotor' => $labaKotor,
            'operasional' => $operasional,
            'kerugian_barang' => $kerugian,
            'laba_bersih' => $labaKotor - $operasional - $kerugian,
            'jumlah_transaksi' => $jumlahTransaksi,
        ];
    }
}
