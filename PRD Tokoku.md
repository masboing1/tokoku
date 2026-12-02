# PRD: Aplikasi Produk

**Versi:** 1.2 (penyesuaian platform dan autentikasi)  
**Platform:** Aplikasi web Laravel 13 (PHP 8.3+) dengan antarmuka Blade/JavaScript dan database relasional yang didukung Laravel. Aset frontend dikelola menggunakan Vite.

## 1. Ringkasan

Aplikasi kasir berbasis web untuk toko berskala minimarket. Aplikasi mendukung beberapa kasir yang bekerja bersamaan, scan barcode, barang tanpa barcode, diskon dan promo berbasis potongan harga, batch dengan tanggal kedaluwarsa, keluar masuk barang, stok opname, riwayat transaksi, laporan laba rugi, laporan barang, dan data pelanggan dengan poin. Data disimpan dalam database relasional dan diakses melalui aplikasi Laravel.

## 2. Tujuan

- Mempercepat checkout melalui scan barcode, dengan target satu item tercatat dalam kurang dari 3 detik.
- Memberi akses sesuai peran, sehingga kasir tidak dapat mengubah harga, promo, stok, atau laporan.
- Memberi pemilik gambaran laba bersih yang akurat, termasuk kerugian akibat barang kedaluwarsa.
- Mencegah barang kedaluwarsa dijual dan mengurangi selisih kas maupun selisih stok.

## 3. Pengguna dan Role

| Role | Hak akses utama |
| --- | --- |
| Admin | Kelola produk, harga, batch, pembelian, supplier, user, promo, dan pelanggan. Buat produk baru dari pembelian. Lakukan stok opname. |
| Kasir | Transaksi penjualan, cari produk, input member, buka dan tutup shift, ajukan retur, lihat riwayat transaksi sendiri hari ini. |
| Supervisor | Semua hak kasir, plus menyetujui retur, void transaksi, diskon manual sampai 25%, persetujuan selisih opname, dan laporan operasional. |
| Pemilik | Hanya melihat seluruh laporan, termasuk laporan laba rugi dan kerugian barang. Tidak memiliki akses ke transaksi penjualan atau tindakan operasional seperti mengelola produk, pembelian, stok, promo, user, dan persetujuan. |

## 4. Ruang Lingkup

**Termasuk dalam versi pertama:**

- Login dan manajemen user dengan role
- Master produk dengan barcode pabrik atau kode internal, dan penjualan barang curah per satuan
- Transaksi penjualan dengan scan (scanner USB atau kamera)
- Pembelian barang masuk, termasuk pembuatan produk baru dari form pembelian
- Batch dan kedaluwarsa, dengan penjualan FEFO dan blokir produk kedaluwarsa
- Mutasi stok (keluar masuk barang), retur, dan stok opname
- Diskon dan promo berbasis potongan harga
- Riwayat transaksi dengan filter dan void
- Laporan laba rugi, laporan barang, dan laporan kerugian kedaluwarsa
- Pelanggan dengan pencarian nomor HP, poin, dan penukaran poin
- Shift kasir

**Tidak termasuk dalam versi pertama:**

- Pembayaran QRIS atau e-wallet yang tercatat otomatis
- Multi-toko atau sinkronisasi pusat-cabang
- Integrasi timbangan digital


## 5. Kebutuhan Fungsional

### 5.1 Login dan Role

- Login dengan username dan password. Password baru disimpan menggunakan hashing password Laravel yang adaptif (bcrypt atau Argon2id) melalui `Hash` facade. Password tidak pernah disimpan sebagai teks biasa. Hash SHA-256 lama dari data yang dimigrasikan hanya diverifikasi untuk kompatibilitas, lalu ditingkatkan ke hashing Laravel setelah login berhasil.
- Sesi disimpan di server dan kedaluwarsa setelah 8 jam tanpa aktivitas.
- Setiap fungsi di server memeriksa role. Menyembunyikan menu di HTML saja tidak cukup.
- User yang dinonaktifkan tidak dihapus, sehingga riwayat transaksinya tetap utuh.

### 5.2 Scan dan Pencarian Produk

- **Scanner USB atau Bluetooth (mode keyboard):** kolom barcode selalu fokus. Saat kode diterima dan Enter ditekan, produk langsung masuk keranjang.
- **Kamera HP atau tablet:** tombol untuk membuka kamera dan membaca barcode melalui library di sisi browser.
- Scan produk yang sama berulang otomatis menambah qty.
- Barcode tidak ditemukan: tampilkan pesan dan izinkan pencarian manual berdasarkan nama atau kode.
- Hanya produk berstatus aktif yang tampil di layar kasir.

### 5.3 Barang Tanpa Barcode

- Setiap produk wajib memiliki kode unik di kolom `barcode`. Jika barang tidak punya barcode pabrik, sistem membuat **kode internal** dengan awalan khusus (misalnya `TK` diikuti nomor urut).
- Sistem dapat mencetak label barcode untuk kode internal dari halaman produk.
- Pencarian manual berdasarkan nama atau kode internal tersedia sebagai cadangan jika label rusak.
- Produk dengan satuan curah (kg, gram) dijual dengan memasukkan berat atau nominal. Harga dihitung dari harga per satuan.
- Kasir tidak boleh mengetik harga bebas. Hanya produk yang sudah terdaftar yang bisa ditambahkan.

### 5.4 Transaksi Penjualan

- Keranjang menampilkan nama produk, qty, harga satuan, diskon item, dan subtotal.
- Qty dapat diubah atau item dihapus sebelum pembayaran.
- Urutan hitung: subtotal dikurangi diskon promo/manual, lalu potongan poin. Hasilnya adalah nilai dibayar pelanggan. Pembayaran tunai menghitung kembalian otomatis; pembayaran non-tunai dicatat dengan metode yang dipilih.
- Sebelum disimpan, sistem memeriksa stok dan batch yang tersedia. Jika stok tidak cukup, transaksi ditolak untuk item tersebut.
- Penyimpanan transaksi, pengurangan batch, dan pembuatan mutasi dilakukan dalam satu transaksi database. Stok dan batch dikunci selama proses perubahan untuk mencegah penjualan bersamaan membuat stok minus.
- Setelah berhasil, nomor struk dibuat dan struk ditampilkan atau dicetak.

### 5.5 Diskon dan Promo

- Setiap promo memiliki kode, nama, jenis (persen atau nominal), nilai, periode berlaku, minimal belanja, cakupan (produk atau kategori), dan status aktif.
- Diskon dapat diterapkan per item atau per struk. Keduanya dapat digabung dengan batas yang ditentukan admin.
- **Diskon manual oleh kasir maksimal 25%.** Di atas batas itu harus disetujui supervisor.
- Semua perhitungan diskon dilakukan di server.
- Nilai diskon yang benar-benar dipakai disimpan di `DetailTransaksi`, sehingga perubahan promo tidak mengubah riwayat.

### 5.6 Batch dan Kedaluwarsa

**Cakupan:** hanya produk dengan `ada_kedaluwarsa = ya`. Produk tanpa kedaluwarsa tidak memakai batch.

**Pembuatan batch:** setiap barang masuk dari pembelian otomatis membuat batch baru dengan tanggal kedaluwarsa, qty awal, qty sisa, dan harga beli.

**Penjualan (FEFO):**

- Stok dikurangi dari batch dengan tanggal kedaluwarsa paling dekat.
- Satu item di keranjang dapat terbagi ke beberapa batch. Kasir hanya melihat satu baris, sedangkan pembagian detailnya tersimpan di mutasi.
- **Produk atau batch yang sudah lewat tanggal kedaluwarsa diblokir dari penjualan**, tanpa tombol untuk melewatinya. Kasir melihat pesan bahwa produk tidak bisa dijual.
- **Peringatan kasir 7 hari:** jika sisa umur batch 7 hari atau kurang, layar kasir menampilkan peringatan, tetapi penjualan tetap diizinkan. Batas ini disimpan di `Pengaturan`.

**Pengecualian:** tidak ada. Jika barang setelah diperiksa masih layak dijual, admin mencatatnya ulang sebagai pembelian baru dengan tanggal kedaluwarsa yang sesuai. Jejak pemeriksaan tercatat di `Log`.

### 5.7 Pembelian dan Produk Baru

**Alur pembelian:**

1. Admin membuka faktur pembelian baru dengan nomor faktur dan supplier.
2. Admin memindai barcode atau mengetik nama barang, lalu mengisi qty dan harga beli.
3. Sistem menyimpan setiap baris sebagai mutasi `masuk`, menambah stok, membuat batch jika diperlukan, dan menghitung ulang harga modal.
4. Faktur ditandai final dan tidak bisa diubah. Koreksi dilakukan dengan retur.

**Harga modal:** rata-rata tertimbang setiap barang masuk.

> Harga modal baru = (stok lama × harga modal lama + qty masuk × harga beli) ÷ (stok lama + qty masuk)

**Produk baru dari pembelian:**

1. Jika barang tidak ditemukan saat pembelian, admin menekan **"Tambah produk baru"**. Form terbuka di halaman pembelian.
2. Jika barang dipindai, barcode sudah terisi. Jika tidak punya barcode, sistem membuat kode internal.
3. Isian wajib saat pembelian: nama, satuan, kategori, harga beli, dan jumlah masuk. Jika produk ditandai `ada_kedaluwarsa = ya`, tanggal kedaluwarsa juga wajib diisi.
4. Produk baru berstatus **draft**. Stok sudah bisa dicatat masuk, tetapi produk tidak tampil di layar kasir.
5. Produk menjadi **aktif** setelah harga jual diisi dan admin mengubah statusnya.
6. Daftar produk draft tampil di dashboard admin sebagai pengingat.

**Aturan:** hanya admin dan supervisor yang dapat membuat produk baru. Pembuatan produk dicatat di `Log`.

### 5.8 Mutasi Stok (Keluar Masuk Barang)

Setiap perubahan stok dicatat sebagai satu baris di `Mutasi_Stok`. Riwayat mutasi menjadi sumber utama, sedangkan kolom `stok` di `Produk` menjadi angka terkini untuk mempercepat tampilan.

**Jenis mutasi:**

- **Masuk:** barang dari pembelian.
- **Keluar jual:** dibuat otomatis saat transaksi disimpan, dengan referensi nomor struk.
- **Retur masuk:** barang dikembalikan pelanggan, atau dari transaksi yang di-void.
- **Retur keluar:** barang dikembalikan ke supplier.
- **Rusak atau kedaluwarsa:** dikeluarkan dengan memilih batch, qty, dan alasan wajib.
- **Penyesuaian:** hasil stok opname.

**Aturan:**

- Setiap mutasi menyimpan stok sebelum dan sesudah, jumlah (positif atau negatif), user, waktu, dan referensi.
- Mutasi tidak bisa diubah atau dihapus. Kesalahan dikoreksi dengan mutasi baru.
- **Stok tidak boleh minus.** Mutasi keluar yang melebihi stok ditolak.

### 5.9 Stok Opname

- Admin atau supervisor memasukkan stok fisik per produk. Opname dapat dilakukan per kategori.
- Sistem menghitung selisih qty dan nilai selisih per produk. Selisih adalah stok fisik dikurangi stok sistem; ambang persetujuan memakai nilai absolut selisih per produk.
- Opname berstatus `draft` selama pengisian. Saat diajukan, sistem menentukan alur persetujuan berdasarkan selisih terbesar per produk.
- Jika seluruh selisih maksimal 10 unit, opname disetujui dan difinalisasi oleh supervisor selain pembuat opname.
- Jika ada selisih lebih dari 10 unit, opname menunggu persetujuan Admin selain pembuat. Jika Admin lain belum tersedia, opname tetap menunggu dan stok belum berubah.
- Setelah disetujui, sistem memfinalisasi opname dan membuat mutasi penyesuaian untuk setiap selisih. Opname final tidak dapat diubah; koreksi dilakukan melalui opname atau mutasi baru.
- Sistem mencatat pembuat, penyetuju, waktu persetujuan, dan alasan selisih di log. Pemilik hanya dapat melihat hasil opname melalui laporan dan tidak menyetujui opname.

### 5.10 Kerugian Barang Kedaluwarsa

- Barang rusak atau kedaluwarsa dikeluarkan lewat mutasi `rusak/kedaluwarsa`.
- Nilai kerugian dihitung sebagai qty × harga modal batch.
- Nilai ini masuk ke laporan laba rugi sebagai **biaya kerugian barang**, terpisah dari HPP penjualan.
- Tabel `biaya` diisi otomatis dari mutasi ini, sehingga tidak perlu input dua kali.

### 5.11 Riwayat Transaksi

- Daftar transaksi dapat difilter berdasarkan tanggal, kasir, metode bayar, dan status.
- Setiap transaksi dapat dilihat detailnya dan struknya dapat dicetak ulang.
- Transaksi tidak pernah dihapus. Pembatalan dilakukan dengan status `void` yang wajib menyertakan alasan; hanya supervisor yang dapat melakukan void.
- Void membalik dampak transaksi secara penuh: omzet dan HPP dikeluarkan dari laporan, stok dikembalikan, biaya potongan poin dibalik, poin didapat dibatalkan, dan poin dipakai dikembalikan.
- Jika poin yang perlu dibatalkan sudah terpakai, saldo tersedia dikurangi sampai nol dan sisanya dicatat sebagai utang poin. Poin dari transaksi berikutnya melunasi utang sebelum menambah saldo yang dapat digunakan.

### 5.12 Retur Pelanggan

- Retur hanya dapat diajukan dalam **7 hari kalender sejak transaksi** dan wajib merujuk transaksi serta item penjualan asal. Retur tanpa transaksi asal tidak diterima pada versi pertama.
- Kasir dapat mengajukan retur dengan memilih item dan qty, kondisi barang, serta alasan. Supervisor menyetujui atau menolak. Admin dapat menyetujui jika Supervisor tidak tersedia. Pengaju tidak boleh menyetujui pengajuannya sendiri.
- Retur sebagian diperbolehkan. Total qty retur yang disetujui untuk item tidak boleh melebihi qty pada transaksi asal.
- Barang layak jual yang belum kedaluwarsa dikembalikan ke batch asal melalui mutasi `retur_masuk`. Barang rusak atau kedaluwarsa tidak menambah stok layak jual; barang tersebut dicatat sebagai kerugian melalui mutasi `rusak_kedaluwarsa`.
- Nilai penjualan yang dikoreksi adalah nilai item setelah diskon item dan alokasi proporsional diskon struk, sebelum potongan poin. Pengembalian dana adalah nilai tersebut dikurangi alokasi proporsional potongan poin, sehingga tidak melebihi jumlah yang benar-benar dibayar untuk item.
- Pengembalian mengikuti metode pembayaran asal. Pengembalian tunai dicatat sebagai tunai; pengembalian non-tunai dilakukan manual melalui kanal asal dan status pelunasannya dicatat.
- Poin didapat dikoreksi dengan menghitung ulang poin atas nilai dibayar tersisa setelah retur kumulatif. Poin dipakai dikembalikan proporsional terhadap pengembalian kumulatif agar pembulatan retur sebagian konsisten.
- Jika poin yang perlu dibatalkan sudah terpakai, saldo tersedia dikurangi sampai nol dan kekurangannya menjadi utang poin. Perolehan berikutnya melunasi utang terlebih dahulu. Retur yang menunggu persetujuan belum mengubah stok, saldo poin, atau laporan.
- Retur dicatat sebagai data terpisah beserta mutasi stok/kerugian dan catatan pengembalian dana/poin. Transaksi asal tidak dihapus atau diubah. Retur berbeda dari void, yang membatalkan seluruh transaksi.

### 5.13 Laporan Laba Rugi

- Harga modal yang digunakan adalah harga modal saat transaksi terjadi, sehingga laporan lama tidak berubah saat harga modal diperbarui.
- Urutan hitung transaksi: subtotal = jumlah harga jual × qty; total setelah diskon = subtotal − diskon promo/manual; potongan poin = poin dipakai × nilai rupiah per poin; nilai dibayar = total setelah diskon − potongan poin. Nilai dibayar tidak boleh negatif.
- Diskon promo/manual mengurangi omzet. Potongan poin tidak mengurangi omzet; nilainya dicatat sebagai biaya kategori `loyalitas`.
- Rumus laporan:
  - Omzet bersih = penjualan setelah diskon promo/manual − nilai penjualan yang dikoreksi dari retur disetujui − penjualan void. Nilai retur yang mengurangi omzet dihitung sebelum potongan poin.
  - HPP bersih = HPP transaksi selesai − HPP seluruh barang retur disetujui − HPP transaksi void.
  - Laba kotor = omzet bersih − HPP bersih.
  - Biaya operasional = total `Biaya` kategori `operasional`.
  - Biaya kerugian barang = total `Biaya` kategori `kerugian_barang`.
  - Biaya loyalitas = potongan poin transaksi selesai − pembalikan potongan poin dari retur/void.
  - Laba bersih = laba kotor − biaya operasional − biaya kerugian barang − biaya loyalitas.
- HPP barang retur yang disetujui dikeluarkan dari HPP penjualan. Jika barang retur rusak/kedaluwarsa, nilai modalnya dicatat sebagai biaya kerugian barang; jika layak jual, barang kembali ke stok.
- Retur yang belum disetujui tidak masuk perhitungan. Laporan tersedia untuk periode harian, mingguan, dan bulanan, dengan perbandingan terhadap periode sebelumnya.
### 5.14 Laporan Barang

- **Stok terkini:** stok per produk, dengan indikator stok menipis (di bawah stok minimum) dan stok habis.
- **Nilai persediaan:** stok × harga modal per produk, dengan total keseluruhan.
- **Rekap keluar masuk:** total masuk, keluar, retur, rusak, dan penyesuaian per periode, dengan filter produk, kategori, dan jenis mutasi.
- **Kartu stok:** riwayat mutasi satu produk secara berurutan dengan saldo berjalan.
- **Batch mendekati kedaluwarsa:** daftar batch yang akan kedaluwarsa dalam 3, 7, dan 14 hari.
- **Fast moving dan slow moving:** produk dengan penjualan tertinggi dan terendah dalam periode tertentu.
- **Riwayat stok opname** beserta nilai selisihnya.
- Semua laporan dapat diekspor ke berkas terpisah.

### 5.15 Pelanggan dan Poin

**Data pelanggan:** id, nama, nomor HP (unik), saldo poin tersedia, utang poin, total belanja, dan tanggal terakhir belanja. Kasir mencari pelanggan dengan nomor HP saat transaksi, atau mendaftarkan pelanggan baru dengan data minimal.

**Mendapat poin:**

- **Poin didapat = pembulatan ke bawah dari nilai dibayar dibagi Rp10.000.** Setiap kelipatan penuh Rp10.000 yang benar-benar dibayar menghasilkan 1 poin; sisa di bawah kelipatan tidak dihitung.
- Nilai dibayar sudah dikurangi diskon promo/manual dan potongan poin. Poin yang diperoleh terlebih dahulu melunasi utang poin jika ada; sisanya menjadi saldo tersedia.
- Poin tersedia berlaku selama **1 tahun kalender sejak tanggal diperoleh**, dapat digunakan sampai dengan tanggal ulang tahun perolehannya, dan kedaluwarsa mulai hari berikutnya.
- Saat penukaran, poin dengan tanggal kedaluwarsa paling dekat digunakan lebih dahulu. Poin yang kedaluwarsa dikeluarkan dari saldo tersedia dan dicatat sebagai mutasi poin.
- Contoh: transaksi dengan nilai dibayar Rp47.500 mendapat 4 poin sebelum pelunasan utang poin.

**Menukar poin:**

- Penukaran minimal **100 poin**.
- **1 poin bernilai Rp100**, sehingga 100 poin = potongan Rp10.000.
- Penukaran dicatat sebagai potongan poin terpisah dan mengurangi saldo poin tersedia. Nilai rupiahnya dicatat sebagai biaya kategori `loyalitas`, bukan pengurang omzet.
- Transaksi yang memakai poin tetap mendapat poin berdasarkan nilai yang benar-benar dibayar setelah diskon dan potongan poin.

**Tampilan:** saldo poin tersedia, utang poin, dan poin yang akan kedaluwarsa muncul saat kasir mencari pelanggan berdasarkan nomor HP.

**Pengaturan:** nilai belanja per poin, minimal penukaran, nilai rupiah per poin, dan masa berlaku poin disimpan di `Pengaturan`.

### 5.16 Shift Kasir

- Kasir membuka shift dengan mencatat uang awal di laci, lalu menutup shift dengan menghitung uang fisik.
- Sistem menampilkan selisih antara uang seharusnya dan uang fisik, dan selisihnya tercatat per kasir.

## 6. Alur Utama

**Penjualan:**

1. Kasir login dan membuka shift.
2. Kasir scan produk. Sistem mengecek status, harga, stok, dan kedaluwarsa. Produk kedaluwarsa ditolak.
3. Kasir memasukkan nomor HP pelanggan jika ada. Saldo poin tampil.
4. Sistem menerapkan promo yang berlaku secara otomatis. Penukaran poin dapat dipilih jika saldo mencukupi.
5. Kasir memilih metode pembayaran dan memasukkan jumlah bayar.
6. Sistem menyimpan transaksi, mengurangi batch secara FEFO, mencatat mutasi, menghitung poin, dan menampilkan kembalian.
7. Struk dicetak atau ditampilkan.

**Barang masuk:** sesuai bagian 5.7.

**Stok opname:** sesuai bagian 5.9.

## 7. Struktur Data

| Tabel database | Kolom |
| --- | --- |
| `Users` | id\_user, username, hash\_password, nama, role (admin/kasir/supervisor/pemilik), status (aktif/nonaktif), dibuat\_pada |
| `Produk` | id\_produk, barcode, jenis\_kode (pabrik/internal), nama, kategori, satuan (pcs/kg/gram/dll.), ada\_kedaluwarsa (ya/tidak), harga\_jual, harga\_modal (rata-rata tertimbang), stok, stok\_minimum, status (draft/aktif/nonaktif) |
| `Batch` | id\_batch, id\_produk, no\_faktur, tanggal\_masuk, tanggal\_kedaluwarsa, qty\_awal, qty\_sisa, harga\_beli, status (aktif/habis/kedaluwarsa) |
| `Supplier` | id\_supplier, nama, kontak, alamat, status |
| `Pembelian` | no\_faktur, tanggal, id\_supplier, total, id\_user, status (draft/final) |
| `Pembelian_Detail` | no\_faktur, id\_produk, qty, harga\_beli, subtotal |
| `Mutasi_Stok` | id\_mutasi, waktu, id\_produk, id\_batch, jenis (masuk/keluar\_jual/retur\_masuk/retur\_keluar/rusak\_kedaluwarsa/penyesuaian), qty (+/−), stok\_sebelum, stok\_sesudah, referensi, harga\_modal, id\_user, keterangan |
| `Opname` | id\_opname, tanggal, id\_user, status (draft/final), total\_selisih\_qty, total\_selisih\_nilai, id\_penyetuju |
| `Opname_Detail` | id\_opname, id\_produk, stok\_sistem, stok\_fisik, selisih, nilai\_selisih |
| `Promo` | id\_promo, kode, nama, jenis (persen/nominal), nilai, mulai, selesai, min\_belanja, cakupan (produk/kategori), status |
| `Transaksi` | no\_struk, waktu, id\_user, id\_pelanggan, id\_shift, subtotal, diskon\_promo\_manual, total\_setelah\_diskon, poin\_potongan, total\_dibayar, bayar, kembali, metode, poin\_didapat, poin\_dipakai, status (selesai/void), alasan\_void, void\_oleh |
| `DetailTransaksi` | no\_struk, id\_produk, id\_batch, qty, harga\_jual, harga\_modal, diskon\_item, alokasi\_diskon\_struk, alokasi\_poin\_potongan, subtotal, nilai\_dibayar |
| `Shift` | id\_shift, id\_user, waktu\_buka, waktu\_tutup, uang\_awal, uang\_seharusnya, uang\_fisik, selisih |
| `Pelanggan` | id\_pelanggan, nama, no\_hp (unik), poin\_tersedia, utang\_poin, total\_belanja, terakhir\_belanja |
| `Mutasi_Poin` | id\_mutasi\_poin, id\_pelanggan, waktu, jenis (didapat/dipakai/kedaluwarsa/dikoreksi/pelunasan\_utang), jumlah, sisa\_poin, tanggal\_kedaluwarsa, referensi, id\_user |
| `Retur` | id\_retur, no\_struk, waktu\_pengajuan, id\_pengaju, id\_penyetuju, status (menunggu\_persetujuan/disetujui/ditolak/final), alasan, nilai\_penjualan\_dikoreksi, total\_pengembalian\_dana, metode\_pengembalian, status\_pengembalian\_dana |
| `Retur_Detail` | id\_retur, no\_struk, id\_produk, id\_batch, qty, kondisi (layak\_jual/rusak/kedaluwarsa), nilai\_penjualan\_dikoreksi, nilai\_pengembalian\_dana, poin\_didapat\_dikoreksi, poin\_dipakai\_dikembalikan, alasan\_kondisi |
| `Biaya` | tanggal, kategori (operasional/kerugian\_barang/loyalitas), keterangan, nominal, referensi, id\_user |
| `Pengaturan` | kunci, nilai (lihat daftar di bawah) |
| `Log` | waktu, id\_user, aksi, objek, detail |

**Isi awal `Pengaturan`:**

| Kunci | Nilai |
| --- | --- |
| `diskon_kasir_maks_persen` | 25 |
| `selisih_opname_maks_unit` | 10 |
| `peringatan_kedaluwarsa_hari` | 7 |
| `poin_per_rupiah` | 10000 |
| `poin_minimal_tukar` | 100 |
| `nilai_rupiah_per_poin` | 100 |
| `masa_berlaku_poin_bulan` | 12 |

## 8. Kebutuhan Non-Fungsional

- **Kinerja:** pencarian produk di bawah 1 detik untuk hingga 5.000 produk. Query database harus menggunakan indeks dan mengambil data secara efisien.
- **Keamanan:** validasi role di server, hash password, dan semua aksi penting tercatat di `Log`.
- **Konkurensi:** maksimal 5 kasir aktif bersamaan per toko. Operasi stok menggunakan transaksi database dan penguncian baris yang sesuai dengan driver database.
- **Ketersediaan:** bergantung pada hosting aplikasi dan database. Jika salah satunya gangguan, transaksi tidak bisa dicatat.
- **Arsip:** transaksi, mutasi, dan batch lama diarsipkan sesuai kebijakan retensi dan kapasitas database. Metode arsip ditetapkan pada implementasi.
- **Browser:** Chrome versi terbaru di komputer kasir dan tablet Android.

## 9. Asumsi dan Risiko

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Kapasitas atau performa database | Query melambat saat data bertambah | Indeks, pemantauan kapasitas, dan kebijakan retensi/arsip |
| Batas kapasitas hosting/database | Transaksi gagal atau aplikasi melambat saat beban tinggi | Pantau pemakaian dan sesuaikan kapasitas layanan dengan kebutuhan toko |
| Dua kasir menjual barang terakhir bersamaan | Stok minus | Transaksi database dan penguncian stok/batch pada proses penjualan |
| Internet mati | Kasir tidak bisa transaksi | Dicatat sebagai risiko; mode offline di luar versi pertama |
| Stok fisik tidak sama dengan catatan | Laba dan stok tidak akurat | Stok opname rutin, misalnya seminggu sekali per kategori |
| Faktur pembelian terlambat diinput | Barang dijual sebelum tercatat | Faktur diinput di hari yang sama, dengan pengingat |
| Harga modal berubah | Laporan laba tidak akurat | Harga modal disalin ke detail transaksi |
| Biaya poin terlalu besar | Margin tergerus | Nilai poin setara cashback 1%; angka bisa diubah di `Pengaturan` |

**Asumsi:** toko memiliki internet yang stabil, komputer kasir atau tablet tersedia, dan scanner barcode berjalan dalam mode keyboard.

## 10. Metrik Keberhasilan

- Rata-rata waktu checkout per struk di bawah 30 detik.
- Selisih kas harian di bawah Rp10.000 setelah dua minggu pemakaian.
- Nol transaksi yang dihapus langsung dari database.
- Nol penjualan produk kedaluwarsa.
- Laporan laba rugi bulanan dapat dicocokkan dengan catatan manual pemilik.

## 11. Status Implementasi dan Rencana Penyelesaian

Status berikut merupakan tinjauan awal terhadap file aplikasi di repository. **Sudah ada implementasi** berarti kode untuk fitur tersebut ditemukan; ini tidak menyatakan fitur sudah lengkap, sesuai seluruh aturan PRD, atau siap produksi.

### 11.1 Sudah ada implementasi awal

| Area | Implementasi yang ditemukan |
| --- | --- |
| Fondasi aplikasi | Laravel, login, role pengguna, pengaturan, profil dan unggah foto/logo |
| Data utama | Produk, kategori, supplier, user, dan pelanggan |
| Pembelian dan stok | Pembelian, produk baru dari pembelian, batch, mutasi stok, barang rusak/kedaluwarsa, retur ke supplier, dan opname |
| Operasional kasir | Penjualan, promo, pelanggan/poin, shift, riwayat transaksi, dan void |
| Laporan | Dashboard, laporan barang, ringkasan pemilik, dan laporan laba rugi awal |

### 11.2 Perlu dilengkapi atau dicocokkan dengan keputusan PRD

| Area | Pekerjaan penyelesaian |
| --- | --- |
| Akses Pemilik | Pastikan Pemilik hanya melihat laporan dan tidak mendapat akses transaksi atau tindakan operasional, termasuk persetujuan opname |
| Stok opname | Terapkan ambang absolut 10 unit per produk, pemisahan pembuat dan penyetuju, status menunggu persetujuan, dan persetujuan Admin untuk selisih di atas ambang |
| Retur pelanggan | Bangun alur retur pada struk asal, batas 7 hari, retur sebagian, persetujuan, kondisi barang, pengembalian dana, serta mutasi stok/kerugian |
| Poin | Terapkan perhitungan berdasarkan nilai dibayar, masa berlaku 1 tahun, penggunaan poin yang paling dekat kedaluwarsa, koreksi retur/void, dan utang poin |
| Laporan laba | Selaraskan omzet, HPP, kerugian barang, dan biaya loyalitas saat penjualan, retur, dan void |
| Identitas toko | Sediakan logo awal Tokoku dan pastikan Admin dapat menggantinya; tampilkan huruf awal nama jika logo tidak tersedia |
| Scan barcode | Pastikan alur scanner keyboard memenuhi target; dukungan pemindaian melalui kamera perlu dikonfirmasi/dilengkapi |
| Laporan dan data | Tambahkan ekspor laporan dan kebijakan arsip/retensi yang dapat dijalankan |
| Kesiapan produksi | Tentukan prosedur deployment, backup, pemulihan database, dan konfigurasi layanan produksi |

### 11.3 Belum dikerjakan dan di luar versi pertama

Fitur berikut tidak termasuk versi pertama dan bukan prasyarat penyelesaian versi pertama:

- Pembayaran QRIS atau e-wallet yang tercatat otomatis.
- Multi-toko atau sinkronisasi pusat-cabang.
- Pemesanan otomatis ke supplier.
- Mode offline.
- Integrasi timbangan digital.
- Aplikasi mobile native.

### 11.4 Kriteria penyelesaian

Fitur yang perlu dilengkapi dinyatakan selesai setelah memenuhi aturan dan hak akses pada bagian terkait serta menjaga konsistensi transaksi, stok, poin, dan laporan pada alur normal maupun koreksi (retur/void). Kesiapan produksi juga memerlukan prosedur operasional yang disepakati sebelum aplikasi digunakan untuk transaksi toko sebenarnya.

## 12. Keputusan yang Disepakati

1. Harga modal memakai rata-rata tertimbang.
2. Stok tidak boleh minus.
3. Kedaluwarsa dicatat per batch, dan batch hanya untuk produk yang memiliki tanggal kedaluwarsa.
4. Produk kedaluwarsa diblokir dari penjualan tanpa pengecualian. Supervisor tidak bisa membatalkan blokir.
5. Peringatan kedaluwarsa di kasir 7 hari sebelum tanggal kedaluwarsa.
6. Kerugian barang kedaluwarsa dicatat sebagai biaya terpisah di laporan laba.
7. Barang baru dapat didaftarkan langsung dari form pembelian dan berstatus draft sampai harga jual diisi.
8. Diskon manual kasir maksimal 25%.
9. Ambang persetujuan opname dihitung dari nilai absolut selisih per produk: maksimal 10 unit disetujui supervisor selain pembuat opname; lebih dari 10 unit disetujui Admin selain pembuat. Opname belum mengubah stok sebelum disetujui dan difinalisasi. Pemilik hanya melihat laporan.
10. Poin didapat adalah pembulatan ke bawah dari nilai dibayar setelah diskon promo/manual dan potongan poin dibagi Rp10.000. Potongan poin dicatat sebagai biaya loyalitas terpisah dan tidak mengurangi omzet.
11. Penukaran poin minimal 100 poin, dengan nilai Rp100 per poin. Poin berlaku 1 tahun kalender sejak diperoleh dan dapat digunakan sampai tanggal ulang tahun perolehannya; poin yang paling dekat kedaluwarsa digunakan lebih dahulu.
12. Jika koreksi retur/void harus membatalkan poin yang sudah terpakai, kekurangannya dicatat sebagai utang poin dan dipotong dari perolehan berikutnya sebelum menambah saldo tersedia.
13. Laporan laba mencatat omzet setelah diskon promo/manual dan sebelum potongan poin. Potongan poin adalah biaya kategori `loyalitas` yang dikurangkan terpisah dalam perhitungan laba bersih.
14. Retur pelanggan maksimal 7 hari kalender dari transaksi asal, wajib merujuk struk/item, dapat dilakukan sebagian, dan memerlukan persetujuan Supervisor atau Admin jika Supervisor tidak tersedia. Retur tidak mengubah transaksi asal; pengembalian dana serta poin dikoreksi secara proporsional.
15. Laporan harian tidak dikirim otomatis melalui WhatsApp atau email.

## 13. Pertanyaan Terbuka

Saat ini tidak ada pertanyaan terbuka yang menghambat versi pertama. Kebijakan dapat ditinjau kembali setelah uji coba di toko.

## 14. Identitas Toko dan Profil (revisi v1.1)

Nama toko, logo, dan foto user tampil di sidebar, struk, dan laporan. Nilainya diatur admin, bukan ditulis tetap di desain.

### 14.1 Identitas toko

- Disimpan di tabel `pengaturan`: `nama_toko`, `alamat_toko`, `telepon_toko`, dan `logo_url`.
- Nilai awal: nama "Tokoku" dan logo toko yang sudah tersedia saat konfigurasi awal.
- Admin dapat mengganti logo kapan saja sesuai kebutuhan. Jika logo tidak tersedia, sidebar dan struk menampilkan huruf awal nama toko dalam kotak berwarna.
- Logo dikelola melalui aplikasi pada penyimpanan file yang dikonfigurasi untuk aplikasi. Format PNG atau JPG, maksimal 500 KB.
- Perubahan nama toko langsung memperbarui judul halaman web di tab browser serta nama toko di sidebar, struk, dan laporan.
- Logo toko yang aktif digunakan pada sidebar, halaman login, dan sebagai favicon di tab browser. Jika logo diganti, favicon ikut diperbarui.
- Hanya admin yang dapat mengubah.

### 14.2 Profil user

- Kolom `foto_url` pada tabel `users`, kosong jika belum diunggah.
- Jika foto kosong, avatar menampilkan inisial nama, misalnya "AB" untuk Admin Budi.
- User dapat mengganti fotonya sendiri dari halaman profil. Admin dapat mengganti foto user lain.
- Format dan ukuran sama dengan logo.

### 14.3 Dampak ke desain

- Sidebar menampilkan logo dan nama toko di atas, serta avatar dan nama user di bawah.
- Halaman login menampilkan logo dan nama toko.
- Judul halaman web menggunakan nama toko dan diperbarui mengikuti pengaturan nama toko.
- Favicon tab browser menggunakan logo toko yang aktif dan diperbarui saat logo diganti.
- Logo, nama toko, foto, dan inisial user diisi dari data, bukan teks tetap.

### 14.4 Keputusan identitas

- Logo toko tersedia sejak konfigurasi awal dan tampil di sidebar serta halaman login. Penggantian logo bersifat opsional dan dapat dilakukan Admin sesuai kebutuhan.
- Nama yang dipakai: "Tokoku". Jika logo tidak tersedia, huruf "T" digunakan sebagai tampilan pengganti.
