<?php

namespace App\Http\Controllers;

use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class RpcController extends Controller
{
    // Nama fungsi dari Kode.gs -> [controller, method]
    private const FUNGSI = [
        'login' => [AuthController::class, 'login'],
        'logout' => [AuthController::class, 'logout'],
        'getProfil' => [AuthController::class, 'getProfil'],
        'getIdentitasPublik' => [PengaturanController::class, 'getIdentitasPublik'],
        'getPengaturan' => [PengaturanController::class, 'getPengaturan'],
        'getDashboard' => [DashboardController::class, 'getDashboard'],
        'listKategori' => [KategoriController::class, 'listKategori'],
        'listProduk' => [ProdukController::class, 'listProduk'],
        'listProdukKasir' => [ProdukController::class, 'listProdukKasir'],
        'cariProduk' => [ProdukController::class, 'cariProduk'],
        'simpanProduk' => [ProdukController::class, 'simpanProduk'],
        'simpanKategori' => [KategoriController::class, 'simpanKategori'],
        'hapusKategori' => [KategoriController::class, 'hapusKategori'],
        'listSupplier' => [SupplierController::class, 'listSupplier'],
        'simpanSupplier' => [SupplierController::class, 'simpanSupplier'],
        'cariProdukBeli' => [PembelianController::class, 'cariProdukBeli'],
        'listPembelian' => [PembelianController::class, 'listPembelian'],
        'simpanDraftPembelian' => [PembelianController::class, 'simpanDraftPembelian'],
        'getDraftPembelian' => [PembelianController::class, 'getDraftPembelian'],
        'simpanPembelian' => [PembelianController::class, 'simpanPembelian'],
    ];

    // Fungsi yang boleh dipanggil tanpa login
    private const PUBLIK = ['login', 'getIdentitasPublik'];

    public function __invoke(Request $request, string $fn)
    {
        if (! isset(self::FUNGSI[$fn])) {
            abort(404, 'Fungsi tidak ditemukan.');
        }

        if (! in_array($fn, self::PUBLIK, true) && ! Auth::check()) {
            throw new AuthenticationException();
        }

        [$kelas, $metode] = self::FUNGSI[$fn];
        $args = (array) $request->input('args', []);

        $hasil = app($kelas)->{$metode}($request, ...$args);

        return response()->json(['result' => $hasil]);
    }
}
