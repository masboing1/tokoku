<?php

namespace App\Http\Controllers;

use App\Models\Produk;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PembelianController extends Controller
{
    // Sama dengan listPembelian di Kode.gs: 30 faktur terbaru
    public function listPembelian(Request $request): array
    {
        $this->wajibRole(['admin', 'supervisor', 'pemilik']);

        return DB::table('pembelian')
            ->orderByDesc('tanggal')
            ->orderByDesc('no_faktur')
            ->limit(30)
            ->get(['no_faktur', 'tanggal', 'supplier', 'total', 'status'])
            ->map(fn ($p) => [
                'no_faktur' => $p->no_faktur,
                'tanggal' => (string) $p->tanggal,
                'supplier' => (string) $p->supplier,
                'total' => (int) $p->total,
                'status' => $p->status,
            ])
            ->values()
            ->all();
    }

    // Sama dengan cariProdukBeli di Kode.gs: semua status (termasuk draft) bisa dibeli
    public function cariProdukBeli(Request $request, string $q): array
    {
        $this->wajibRole(['admin', 'supervisor']);

        $q = strtolower(trim($q));
        if ($q === '') {
            return [];
        }

        return Produk::query()
            ->where(function ($x) use ($q) {
                $x->whereRaw('LOWER(barcode) = ?', [$q])
                    ->orWhereRaw('LOWER(nama) LIKE ?', ['%'.$q.'%']);
            })
            ->limit(15)
            ->get()
            ->map(fn ($p) => [
                'id_produk' => $p->id_produk,
                'barcode' => (string) $p->barcode,
                'nama' => $p->nama,
                'satuan' => $p->satuan,
                'kategori' => (string) $p->kategori,
                'ada_kedaluwarsa' => (bool) $p->ada_kedaluwarsa,
                'harga_modal' => (int) $p->harga_modal,
                'stok' => (float) $p->stok,
                'status' => $p->status,
            ])
            ->values()
            ->all();
    }

    // Sama dengan simpanDraftPembelian di Kode.gs
    public function simpanDraftPembelian(Request $request, array $d): array
    {
        $user = $this->wajibRole(['admin', 'supervisor']);

        $noFaktur = trim((string) ($d['no_faktur'] ?? ''));
        if ($noFaktur === '') {
            throw new \RuntimeException('Nomor faktur wajib diisi.');
        }

        $idSupplier = (string) ($d['id_supplier'] ?? '');
        $supplier = $idSupplier !== ''
            ? DB::table('supplier')->where('id_supplier', $idSupplier)->first()
            : null;
        $tanggal = $this->tanggalFaktur($d['tanggal'] ?? null);
        $items = is_array($d['items'] ?? null) ? $d['items'] : [];

        return DB::transaction(function () use ($user, $noFaktur, $supplier, $tanggal, $items) {
            $ada = DB::table('pembelian')->where('no_faktur', $noFaktur)->lockForUpdate()->first();
            if ($ada && $ada->status !== 'draft') {
                throw new \RuntimeException('Nomor faktur sudah final.');
            }

            $total = 0;
            $detail = [];
            foreach ($items as $it) {
                $qty = (float) ($it['qty'] ?? 0);
                $harga = (int) round((float) ($it['harga_beli'] ?? 0));
                $sub = (int) round($qty * $harga);
                $total += $sub;

                $detail[] = [
                    'no_faktur' => $noFaktur,
                    'id_produk' => ($it['id_produk'] ?? '') ?: null,
                    'barcode' => trim((string) ($it['barcode'] ?? '')) ?: null,
                    'nama' => trim((string) ($it['nama'] ?? '')),
                    'satuan' => $it['satuan'] ?? 'pcs',
                    'kategori' => ($it['kategori'] ?? '') ?: null,
                    'ada_kedaluwarsa' => ! empty($it['ada_kedaluwarsa']),
                    'qty' => $qty,
                    'harga_beli' => $harga,
                    'tanggal_kedaluwarsa' => $this->tanggalOpsional($it['tanggal_kedaluwarsa'] ?? null),
                    'subtotal' => $sub,
                ];
            }

            $header = [
                'tanggal' => $tanggal,
                'id_supplier' => $supplier?->id_supplier,
                'supplier' => $supplier?->nama ?? '',
                'total' => $total,
                'id_user' => $user->id_user,
                'status' => 'draft',
                'updated_at' => now(),
            ];

            if ($ada) {
                DB::table('pembelian')->where('no_faktur', $noFaktur)->update($header);
            } else {
                DB::table('pembelian')->insert($header + ['no_faktur' => $noFaktur, 'created_at' => now()]);
            }

            DB::table('pembelian_detail')->where('no_faktur', $noFaktur)->delete();
            if ($detail) {
                DB::table('pembelian_detail')->insert($detail);
            }

            $this->catat($user->id_user, 'simpan_draft_pembelian', 'Pembelian', $noFaktur);

            return ['no_faktur' => $noFaktur, 'total' => $total, 'jumlah_item' => count($items)];
        });
    }

    // Sama dengan getDraftPembelian di Kode.gs
    public function getDraftPembelian(Request $request, string $noFaktur): array
    {
        $this->wajibRole(['admin', 'supervisor']);

        $h = DB::table('pembelian')->where('no_faktur', $noFaktur)->first();
        if (! $h || $h->status !== 'draft') {
            throw new \RuntimeException('Draft tidak ditemukan.');
        }

        $items = DB::table('pembelian_detail as d')
            ->leftJoin('produk as p', 'p.id_produk', '=', 'd.id_produk')
            ->where('d.no_faktur', $noFaktur)
            ->orderBy('d.id')
            ->get([
                'd.id_produk', 'd.barcode', 'd.nama', 'd.satuan', 'd.kategori',
                'd.ada_kedaluwarsa', 'd.qty', 'd.harga_beli', 'd.tanggal_kedaluwarsa',
                'p.stok', 'p.harga_modal',
            ])
            ->map(fn ($x) => [
                'id_produk' => (string) $x->id_produk,
                'barcode' => (string) $x->barcode,
                'nama' => (string) $x->nama,
                'satuan' => (string) $x->satuan,
                'kategori' => (string) $x->kategori,
                'ada_kedaluwarsa' => (bool) $x->ada_kedaluwarsa,
                'qty' => (float) $x->qty,
                'harga_beli' => (int) $x->harga_beli,
                'tanggal_kedaluwarsa' => (string) $x->tanggal_kedaluwarsa,
                'stok' => (float) ($x->stok ?? 0),
                'harga_modal' => (int) ($x->harga_modal ?? 0),
            ])
            ->values()
            ->all();

        return [
            'no_faktur' => $h->no_faktur,
            'id_supplier' => (string) $h->id_supplier,
            'tanggal' => (string) $h->tanggal,
            'items' => $items,
        ];
    }

    // Sama dengan simpanPembelian di Kode.gs. Validasi semua baris dulu, lalu tulis dalam satu transaksi.
    public function simpanPembelian(Request $request, array $d): array
    {
        $user = $this->wajibRole(['admin', 'supervisor']);

        $noFaktur = trim((string) ($d['no_faktur'] ?? ''));
        if ($noFaktur === '') {
            throw new \RuntimeException('Nomor faktur wajib diisi.');
        }

        $items = is_array($d['items'] ?? null) ? $d['items'] : [];
        if (! $items) {
            throw new \RuntimeException('Faktur belum berisi barang.');
        }

        $idSupplier = (string) ($d['id_supplier'] ?? '');
        $supplier = $idSupplier !== ''
            ? DB::table('supplier')->where('id_supplier', $idSupplier)->first()
            : null;
        if (! $supplier || $supplier->status !== 'aktif') {
            throw new \RuntimeException('Pilih supplier yang aktif.');
        }

        $tanggal = $this->tanggalFaktur($d['tanggal'] ?? null);

        return DB::transaction(function () use ($user, $noFaktur, $items, $supplier, $tanggal) {
            $headerLama = DB::table('pembelian')->where('no_faktur', $noFaktur)->lockForUpdate()->first();
            if ($headerLama && $headerLama->status !== 'draft') {
                throw new \RuntimeException('Nomor faktur sudah ada.');
            }

            // Tahap 1: validasi semua baris. Belum ada yang ditulis.
            $rencana = [];
            $namaBaru = [];
            $barcodeBaru = [];

            foreach ($items as $i => $it) {
                $qty = (float) ($it['qty'] ?? 0);
                $harga = (int) round((float) ($it['harga_beli'] ?? 0));
                $label = $it['nama'] ?? $it['barcode'] ?? ('baris '.($i + 1));

                if ($qty <= 0 || $harga <= 0) {
                    throw new \RuntimeException("Qty dan harga beli harus lebih dari 0 ({$label}).");
                }

                $idProduk = (string) ($it['id_produk'] ?? '');
                $p = null;

                if ($idProduk !== '') {
                    $p = Produk::lockForUpdate()->find($idProduk);
                    if (! $p) {
                        throw new \RuntimeException("Produk untuk {$label} tidak ditemukan.");
                    }
                    $ada = (bool) $p->ada_kedaluwarsa;
                } else {
                    $nama = trim((string) ($it['nama'] ?? ''));
                    $barcode = trim((string) ($it['barcode'] ?? ''));

                    if ($nama === '') {
                        throw new \RuntimeException('Nama produk baru wajib diisi.');
                    }
                    if (in_array(mb_strtolower($nama), $namaBaru, true)
                        || Produk::whereRaw('LOWER(nama) = ?', [mb_strtolower($nama)])->exists()) {
                        throw new \RuntimeException('Nama "'.$nama.'" sudah ada. Pilih dari hasil pencarian.');
                    }
                    if ($barcode !== '' && (in_array($barcode, $barcodeBaru, true)
                        || Produk::where('barcode', $barcode)->exists())) {
                        throw new \RuntimeException('Barcode '.$barcode.' sudah dipakai produk lain.');
                    }

                    $namaBaru[] = mb_strtolower($nama);
                    if ($barcode !== '') {
                        $barcodeBaru[] = $barcode;
                    }
                    $ada = ! empty($it['ada_kedaluwarsa']);
                }

                $tglKed = $this->tanggalOpsional($it['tanggal_kedaluwarsa'] ?? null);
                if ($ada && ! $tglKed) {
                    throw new \RuntimeException("Tanggal kedaluwarsa wajib diisi untuk {$label}.");
                }

                $rencana[] = compact('it', 'p', 'qty', 'harga', 'ada', 'tglKed');
            }

            // Tahap 2: tulis
            $waktu = now();
            $stokNow = [];
            $modalNow = [];
            $total = 0;

            foreach ($rencana as $r) {
                $p = $r['p'];

                if (! $p) {
                    $barcodeInput = trim((string) ($r['it']['barcode'] ?? ''));
                    $p = Produk::create([
                        'id_produk' => 'P'.strtolower(Str::random(8)),
                        'barcode' => $barcodeInput !== '' ? $barcodeInput : $this->kodeInternalBaru(),
                        'jenis_kode' => $barcodeInput !== '' ? 'pabrik' : 'internal',
                        'nama' => trim((string) $r['it']['nama']),
                        'kategori' => (string) ($r['it']['kategori'] ?? ''),
                        'satuan' => $r['it']['satuan'] ?? 'pcs',
                        'ada_kedaluwarsa' => $r['ada'],
                        'harga_jual' => 0,
                        'harga_modal' => 0,
                        'stok' => 0,
                        'stok_minimum' => 0,
                        'status' => 'draft',
                        'created_by' => $user->username,
                        'updated_by' => $user->username,
                    ]);
                }

                $id = $p->id_produk;
                $stokLama = $stokNow[$id] ?? (float) $p->stok;
                $modalLama = $modalNow[$id] ?? (float) $p->harga_modal;
                $stokBaru = $stokLama + $r['qty'];

                // Harga modal baru = rata-rata tertimbang
                $modalBaru = $stokBaru > 0
                    ? (int) round(($stokLama * $modalLama + $r['qty'] * $r['harga']) / $stokBaru)
                    : $r['harga'];

                $stokNow[$id] = $stokBaru;
                $modalNow[$id] = $modalBaru;

                $idBatch = null;
                if ($r['ada']) {
                    $idBatch = 'B'.strtolower(Str::random(8));
                    DB::table('batch')->insert([
                        'id_batch' => $idBatch,
                        'id_produk' => $id,
                        'no_faktur' => $noFaktur,
                        'tanggal_masuk' => $tanggal,
                        'tanggal_kedaluwarsa' => $r['tglKed'],
                        'qty_awal' => $r['qty'],
                        'qty_sisa' => $r['qty'],
                        'harga_beli' => $r['harga'],
                        'status' => 'aktif',
                    ]);
                }

                DB::table('mutasi_stok')->insert([
                    'id_mutasi' => 'M'.strtolower(Str::random(8)),
                    'waktu' => $waktu,
                    'id_produk' => $id,
                    'id_batch' => $idBatch,
                    'jenis' => 'masuk',
                    'qty' => $r['qty'],
                    'stok_sebelum' => $stokLama,
                    'stok_sesudah' => $stokBaru,
                    'referensi' => $noFaktur,
                    'harga_modal' => $modalBaru,
                    'id_user' => $user->id_user,
                    'keterangan' => '',
                ]);

                $total += $r['qty'] * $r['harga'];
            }

            foreach ($stokNow as $id => $stok) {
                DB::table('produk')->where('id_produk', $id)->update([
                    'stok' => $stok,
                    'harga_modal' => $modalNow[$id],
                    'updated_by' => $user->username,
                    'updated_at' => now(),
                ]);
            }

            $dataHeader = [
                'tanggal' => $tanggal,
                'id_supplier' => $supplier->id_supplier,
                'supplier' => $supplier->nama,
                'total' => (int) round($total),
                'id_user' => $user->id_user,
                'status' => 'final',
                'updated_at' => now(),
            ];

            if ($headerLama) {
                DB::table('pembelian')->where('no_faktur', $noFaktur)->update($dataHeader);
            } else {
                DB::table('pembelian')->insert($dataHeader + ['no_faktur' => $noFaktur, 'created_at' => now()]);
            }

            // Baris draft tidak disimpan lagi setelah faktur final
            DB::table('pembelian_detail')->where('no_faktur', $noFaktur)->delete();

            $this->catat($user->id_user, 'pembelian', 'Pembelian', $noFaktur);

            return [
                'no_faktur' => $noFaktur,
                'total' => (int) round($total),
                'jumlah_item' => count($items),
            ];
        });
    }

    // Tanggal faktur. Jika kosong atau tidak valid, dipakai tanggal hari ini.
    private function tanggalFaktur($v): string
    {
        return $this->tanggalOpsional($v) ?? now()->toDateString();
    }

    // Mengembalikan null jika bukan tanggal yang valid (format YYYY-MM-DD)
    private function tanggalOpsional($v): ?string
    {
        $t = (string) $v;
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $t)) {
            return null;
        }

        [$y, $m, $d] = array_map('intval', explode('-', $t));

        return checkdate($m, $d, $y) ? $t : null;
    }

    // Sama logikanya dengan kodeInternal di ProdukController
    private function kodeInternalBaru(): string
    {
        $max = 0;

        DB::table('produk')
            ->where('barcode', 'like', 'TK-%')
            ->pluck('barcode')
            ->each(function ($b) use (&$max) {
                if (preg_match('/^TK-(\d+)$/', (string) $b, $m)) {
                    $max = max($max, (int) $m[1]);
                }
            });

        return 'TK-'.str_pad((string) ($max + 1), 4, '0', STR_PAD_LEFT);
    }
}
