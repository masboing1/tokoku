<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DemoProdukSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $data = [
            'Sembako' => [
                ['Beras Pandan Wangi 5 kg', 'pcs', 72000, 84000, 24, 5],
                ['Minyak Goreng 1 L', 'pcs', 15500, 18000, 36, 8],
                ['Gula Pasir 1 kg', 'pcs', 14500, 17000, 30, 8],
                ['Tepung Terigu 1 kg', 'pcs', 10500, 12500, 28, 6],
                ['Garam Dapur 500 g', 'pcs', 3500, 5000, 40, 10],
            ],
            'Minuman' => [
                ['Air Mineral 600 ml', 'pcs', 2000, 3000, 60, 12],
                ['Teh Melati 350 ml', 'pcs', 3500, 5000, 48, 10],
                ['Kopi Susu Sachet', 'pcs', 1800, 2500, 72, 15],
                ['Susu UHT Cokelat 250 ml', 'pcs', 4500, 6000, 36, 8],
                ['Jus Jeruk 250 ml', 'pcs', 4000, 5500, 30, 8],
            ],
            'Makanan' => [
                ['Mi Instan Goreng', 'pcs', 2600, 3500, 80, 15],
                ['Roti Tawar 350 g', 'pcs', 12500, 15000, 18, 5],
                ['Biskuit Cokelat 120 g', 'pcs', 6500, 8500, 24, 6],
                ['Keripik Singkong 100 g', 'pcs', 7000, 9500, 22, 6],
                ['Sarden Saus Tomat 155 g', 'pcs', 11500, 14000, 20, 5],
            ],
            'Perawatan & Kebersihan' => [
                ['Sabun Mandi 85 g', 'pcs', 4000, 5500, 30, 8],
                ['Sampo 170 ml', 'pcs', 14500, 18000, 18, 5],
                ['Pasta Gigi 120 g', 'pcs', 10500, 13500, 20, 5],
                ['Deterjen Bubuk 800 g', 'pcs', 16500, 20000, 16, 4],
                ['Tisu Wajah 250 lembar', 'pcs', 9500, 12000, 24, 6],
            ],
        ];

        DB::transaction(function () use ($data): void {
            $nomorProduk = 0;

            foreach ($data as $namaKategori => $produkKategori) {
                $idKategori = DB::table('kategori')
                    ->where('nama', $namaKategori)
                    ->value('id_kategori');

                if (! $idKategori) {
                    $idKategori = 'KD'.strtolower(Str::random(10));
                    DB::table('kategori')->insert([
                        'id_kategori' => $idKategori,
                        'nama' => $namaKategori,
                        'keterangan' => 'Kategori data demo Tokoku.',
                        'status' => 'aktif',
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }

                foreach ($produkKategori as [$nama, $satuan, $hargaModal, $hargaJual, $stok, $stokMinimum]) {
                    $nomorProduk++;
                    $barcode = sprintf('DEMO-%04d', $nomorProduk);

                    if (DB::table('produk')->where('barcode', $barcode)->exists()) {
                        continue;
                    }

                    DB::table('produk')->insert([
                        'id_produk' => 'DM'.strtolower(Str::random(12)),
                        'barcode' => $barcode,
                        'jenis_kode' => 'internal',
                        'nama' => $nama,
                        'kategori' => $namaKategori,
                        'satuan' => $satuan,
                        'ada_kedaluwarsa' => false,
                        'harga_jual' => $hargaJual,
                        'harga_modal' => $hargaModal,
                        'stok' => $stok,
                        'stok_minimum' => $stokMinimum,
                        'status' => 'aktif',
                        'created_by' => null,
                        'updated_by' => null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        });

        $this->command?->info('Seeder demo menambahkan 20 produk dalam 4 kategori (produk dengan barcode demo yang sudah ada dilewati).');
    }
}
