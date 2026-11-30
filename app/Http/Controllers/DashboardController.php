<?php

namespace App\Http\Controllers;

use App\Models\Produk;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    // Sama dengan getDashboard di Kode.gs
    public function getDashboard(Request $request): array
    {
        $hari = now()->toDateString();

        $peringatanHari = (int) (DB::table('pengaturan')
            ->where('kunci', 'peringatan_kedaluwarsa_hari')
            ->value('nilai') ?: 7);

        $transaksi = DB::table('transaksi')
            ->where('status', 'selesai')
            ->whereDate('waktu', $hari)
            ->get(['total', 'metode']);

        $metode = [];
        foreach ($transaksi as $t) {
            $metode[$t->metode] = ($metode[$t->metode] ?? 0) + (int) $t->total;
        }

        $stokMenipis = Produk::where('status', 'aktif')
            ->whereColumn('stok', '<', 'stok_minimum')
            ->count();

        // Termasuk batch yang sudah lewat tanggal, sama seperti di Kode.gs
        $batchKedaluwarsa = DB::table('batch')
            ->where('status', 'aktif')
            ->where('qty_sisa', '>', 0)
            ->whereDate('tanggal_kedaluwarsa', '<=', now()->addDays($peringatanHari)->toDateString())
            ->count();

        return [
            'penjualan_hari_ini' => (int) $transaksi->sum('total'),
            'jumlah_transaksi' => $transaksi->count(),
            'stok_menipis' => $stokMenipis,
            'batch_kedaluwarsa' => $batchKedaluwarsa,
            'metode' => $metode,
        ];
    }
}
