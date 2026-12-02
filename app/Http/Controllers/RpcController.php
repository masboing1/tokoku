<?php

namespace App\Http\Controllers;

use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class RpcController extends Controller
{
    // Nama fungsi yang dipanggil Index.html -> [controller, method]
    private const FUNGSI = [
        // Login dan profil
        'login' => [AuthController::class, 'login'],
        'logout' => [AuthController::class, 'logout'],
        'getProfil' => [AuthController::class, 'getProfil'],
        'gantiPassword' => [ProfilController::class, 'gantiPassword'],
        'uploadFotoProfil' => [ProfilController::class, 'uploadFotoProfil'],

        // Pengaturan
        'getIdentitasPublik' => [PengaturanController::class, 'getIdentitasPublik'],
        'getPengaturan' => [PengaturanController::class, 'getPengaturan'],
        'simpanPengaturan' => [PengaturanController::class, 'simpanPengaturan'],
        'uploadLogo' => [PengaturanController::class, 'uploadLogo'],

        // Kelola user
        'listUsers' => [UserController::class, 'listUsers'],
        'simpanUser' => [UserController::class, 'simpanUser'],
        'resetPasswordUser' => [UserController::class, 'resetPasswordUser'],
        'ubahStatusUser' => [UserController::class, 'ubahStatusUser'],
        'hapusUser' => [UserController::class, 'hapusUser'],

        // Dashboard
        'getDashboard' => [DashboardController::class, 'getDashboard'],

        // Produk dan kategori
        'listProduk' => [ProdukController::class, 'listProduk'],
        'listProdukKasir' => [ProdukController::class, 'listProdukKasir'],
        'cariProduk' => [ProdukController::class, 'cariProduk'],
        'simpanProduk' => [ProdukController::class, 'simpanProduk'],
        'hapusProduk' => [ProdukController::class, 'hapusProduk'],
        'listKategori' => [KategoriController::class, 'listKategori'],
        'simpanKategori' => [KategoriController::class, 'simpanKategori'],
        'hapusKategori' => [KategoriController::class, 'hapusKategori'],

        // Supplier dan pembelian
        'listSupplier' => [SupplierController::class, 'listSupplier'],
        'simpanSupplier' => [SupplierController::class, 'simpanSupplier'],
        'hapusSupplier' => [SupplierController::class, 'hapusSupplier'],
        'cariProdukBeli' => [PembelianController::class, 'cariProdukBeli'],
        'listPembelian' => [PembelianController::class, 'listPembelian'],
        'simpanDraftPembelian' => [PembelianController::class, 'simpanDraftPembelian'],
        'getDraftPembelian' => [PembelianController::class, 'getDraftPembelian'],
        'simpanPembelian' => [PembelianController::class, 'simpanPembelian'],

        // Mutasi dan opname
        'listMutasi' => [MutasiController::class, 'listMutasi'],
        'listBatchAktif' => [MutasiController::class, 'listBatchAktif'],
        'catatRusak' => [MutasiController::class, 'catatRusak'],
        'catatReturKeluar' => [MutasiController::class, 'catatReturKeluar'],
        'listOpname' => [OpnameController::class, 'listOpname'],
        'mulaiOpname' => [OpnameController::class, 'mulaiOpname'],
        'getOpname' => [OpnameController::class, 'getOpname'],
        'simpanOpnameFisik' => [OpnameController::class, 'simpanOpnameFisik'],
        'finalisasiOpname' => [OpnameController::class, 'finalisasiOpname'],
        'setujuiOpname' => [OpnameController::class, 'setujuiOpname'],

        // Pelanggan
        'listPelanggan' => [PelangganController::class, 'listPelanggan'],
        'simpanPelanggan' => [PelangganController::class, 'simpanPelanggan'],
        'hapusPelanggan' => [PelangganController::class, 'hapusPelanggan'],
        'cariPelanggan' => [PelangganController::class, 'cariPelanggan'],

        // Promo
        'listPromo' => [PromoController::class, 'listPromo'],
        'simpanPromo' => [PromoController::class, 'simpanPromo'],
        'hapusPromo' => [PromoController::class, 'hapusPromo'],
        'hitungPromoOtomatis' => [PromoController::class, 'hitungPromoOtomatis'],

        // Kasir
        'getShift' => [KasirController::class, 'getShift'],
        'listRiwayatShift' => [KasirController::class, 'listRiwayatShift'],
        'bukaShift' => [KasirController::class, 'bukaShift'],
        'tutupShift' => [KasirController::class, 'tutupShift'],
        'segarkanKeranjang' => [KasirController::class, 'segarkanKeranjang'],
        'simpanTransaksi' => [KasirController::class, 'simpanTransaksi'],

        // Riwayat dan void
        'listRiwayat' => [RiwayatController::class, 'listRiwayat'],
        'listUserTransaksi' => [RiwayatController::class, 'listUserTransaksi'],
        'getDetailTransaksi' => [RiwayatController::class, 'getDetailTransaksi'],
        'getRingkasanPenjualan' => [RiwayatController::class, 'getRingkasanPenjualan'],
        'voidTransaksi' => [RiwayatController::class, 'voidTransaksi'],

        // Laporan
        'getLaporanBarang' => [LaporanController::class, 'getLaporanBarang'],
        'getLabaRugi' => [LaporanController::class, 'getLabaRugi'],
    ];

    // Boleh dipanggil tanpa login
    private const PUBLIK = ['login', 'getIdentitasPublik'];

    // Saat password masih sementara, hanya fungsi ini yang boleh dipanggil
    private const SAAT_WAJIB_GANTI = ['logout', 'getProfil', 'getPengaturan', 'gantiPassword', 'getIdentitasPublik'];

    public function __invoke(Request $request, string $fn)
    {
        if (! isset(self::FUNGSI[$fn])) {
            abort(404, 'Fungsi tidak ditemukan.');
        }

        if (! in_array($fn, self::PUBLIK, true)) {
            if (! Auth::check()) {
                throw new AuthenticationException;
            }

            if (Auth::user()->wajib_ganti_password && ! in_array($fn, self::SAAT_WAJIB_GANTI, true)) {
                throw new \RuntimeException('Ganti password sementara dulu sebelum melanjutkan.');
            }
        }

        [$kelas, $metode] = self::FUNGSI[$fn];
        // Argumen null (dikirim browser sebagai undefined) diubah menjadi string kosong
        $args = array_map(fn ($v) => $v ?? '', (array) $request->input('args', []));

        $hasil = app($kelas)->{$metode}($request, ...$args);

        return response()->json(['result' => $hasil]);
    }
}
