<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\Hp;
use App\Support\Pengaturan;
use App\Support\Promo;
use App\Support\Waktu;
use Carbon\Carbon;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class KasirController extends Controller
{
    // Sama dengan getShift di Kode.gs
    public function getShift(Request $request): ?array
    {
        $s = $this->userLogin();
        $sh = $this->shiftAktif($s->id_user);

        return $sh ? [
            'id_shift' => $sh->id_shift,
            'waktu_buka' => Carbon::parse($sh->waktu_buka)->format('Y-m-d H:i'),
            'uang_awal' => (int) $sh->uang_awal,
            'uang_seharusnya' => $this->hitungUangSeharusnya($sh),
        ] : null;
    }

    public function listRiwayatShift(Request $request, array $filter = []): array
    {
        $user = $this->wajibRole(['admin', 'kasir', 'supervisor', 'pemilik']);
        $hariIni = now()->toDateString();
        $dari = Waktu::valid($filter['dari'] ?? null) ?? now()->subDays(29)->toDateString();
        $sampai = Waktu::valid($filter['sampai'] ?? null) ?? $hariIni;

        if ($dari > $sampai) {
            throw new \RuntimeException('Tanggal awal tidak boleh setelah tanggal akhir.');
        }

        $penjualanTunai = DB::table('transaksi as t')
            ->join('shift as sf', 'sf.id_shift', '=', 't.id_shift')
            ->select('t.id_shift')
            ->selectRaw('SUM(t.total) as total_tunai')
            ->where('t.status', 'selesai')
            ->where('t.metode', 'Tunai')
            ->whereNull('sf.waktu_tutup')
            ->whereBetween('sf.waktu_buka', [$dari.' 00:00:00', $sampai.' 23:59:59'])
            ->groupBy('t.id_shift');

        $query = DB::table('shift as s')
            ->leftJoin('users as u', 'u.id_user', '=', 's.id_user')
            ->leftJoinSub($penjualanTunai, 'pt', 'pt.id_shift', '=', 's.id_shift')
            ->whereBetween('s.waktu_buka', [$dari.' 00:00:00', $sampai.' 23:59:59']);

        if ($user->role === 'kasir') {
            $query->where('s.id_user', $user->id_user);
        }

        return $query->orderByDesc('s.waktu_buka')
            ->limit(300)
            ->get([
                's.id_shift', 's.waktu_buka', 's.waktu_tutup', 's.uang_awal',
                's.uang_seharusnya', 's.uang_fisik', 's.selisih', 'u.nama as kasir', 'pt.total_tunai',
            ])
            ->map(fn ($shift) => [
                'id_shift' => (string) $shift->id_shift,
                'kasir' => (string) ($shift->kasir ?? '-'),
                'waktu_buka' => Carbon::parse($shift->waktu_buka)->format('Y-m-d H:i'),
                'waktu_tutup' => $shift->waktu_tutup
                    ? Carbon::parse($shift->waktu_tutup)->format('Y-m-d H:i')
                    : null,
                'uang_awal' => (int) $shift->uang_awal,
                'uang_seharusnya' => $shift->uang_seharusnya !== null
                    ? (int) $shift->uang_seharusnya
                    : ($shift->waktu_tutup === null
                        ? (int) $shift->uang_awal + (int) $shift->total_tunai
                        : null),
                'uang_fisik' => $shift->uang_fisik !== null ? (int) $shift->uang_fisik : null,
                'selisih' => $shift->selisih !== null ? (int) $shift->selisih : null,
            ])
            ->values()
            ->all();
    }

    // Sama dengan bukaShift di Kode.gs
    public function bukaShift(Request $request, float $uangAwal): string
    {
        $s = $this->wajibRole(['admin', 'kasir', 'supervisor']);

        return DB::transaction(function () use ($s, $uangAwal) {
            if ($this->shiftAktif($s->id_user)) {
                throw new \RuntimeException('Shift masih aktif.');
            }

            $id = 'SH'.strtolower(Str::random(8));
            DB::table('shift')->insert([
                'id_shift' => $id,
                'id_user' => $s->id_user,
                'waktu_buka' => now(),
                'waktu_tutup' => null,
                'uang_awal' => (int) round($uangAwal),
                'uang_fisik' => null,
                'uang_seharusnya' => null,
                'selisih' => null,
            ]);

            return $id;
        });
    }

    // Sama dengan tutupShift di Kode.gs
    public function tutupShift(Request $request, float $uangFisik, bool $hitungFisik): array
    {
        $s = $this->userLogin();

        return DB::transaction(function () use ($s, $uangFisik, $hitungFisik) {
            $sh = DB::table('shift')
                ->where('id_user', $s->id_user)
                ->whereNull('waktu_tutup')
                ->lockForUpdate()
                ->first();
            if (! $sh) {
                throw new \RuntimeException('Tidak ada shift yang aktif.');
            }

            $seharusnya = $this->hitungUangSeharusnya($sh);
            $fisik = $hitungFisik ? (int) round($uangFisik) : null;
            $selisih = $fisik !== null ? $fisik - $seharusnya : null;

            DB::table('shift')->where('id_shift', $sh->id_shift)->update([
                'waktu_tutup' => now(),
                'uang_fisik' => $fisik,
                'uang_seharusnya' => $seharusnya,
                'selisih' => $selisih,
            ]);

            return [
                'seharusnya' => $seharusnya,
                'fisik' => $fisik,
                'selisih' => $selisih,
                'sudah_dihitung' => $hitungFisik,
            ];
        });
    }

    private function hitungUangSeharusnya(object $shift): int
    {
        $tunai = (int) DB::table('transaksi')
            ->where('id_shift', $shift->id_shift)
            ->where('status', 'selesai')
            ->where('metode', 'Tunai')
            ->sum('total');

        return (int) $shift->uang_awal + $tunai;
    }

    // Sama dengan segarkanKeranjang di Kode.gs. Dibaca ulang sebelum bayar.
    public function segarkanKeranjang(Request $request, array $ids): array
    {
        $this->userLogin();

        $hasil = [];
        foreach ($ids as $id) {
            $id = (string) $id;
            $p = DB::table('produk')->where('id_produk', $id)->first();

            if (! $p) {
                $hasil[] = ['id_produk' => $id, 'ada' => false];

                continue;
            }

            $terdekat = $p->ada_kedaluwarsa ? $this->kedaluwarsaTerdekat($id) : null;

            $hasil[] = [
                'id_produk' => $id,
                'ada' => true,
                'nama' => $p->nama,
                'barcode' => (string) $p->barcode,
                'satuan' => $p->satuan,
                'kategori' => (string) $p->kategori,
                'ada_kedaluwarsa' => (bool) $p->ada_kedaluwarsa,
                'harga_jual' => (int) $p->harga_jual,
                'harga_modal' => (int) $p->harga_modal,
                'stok' => (float) $p->stok,
                'stok_minimum' => (float) $p->stok_minimum,
                'status' => $p->status,
                'kedaluwarsa_terdekat' => $terdekat ?? '',
                'sisa_hari' => Waktu::sisaHari($terdekat),
            ];
        }

        return $hasil;
    }

    // Sama dengan simpanTransaksi di Kode.gs.
    // req_id yang sama tidak membuat transaksi ganda (klik dua kali atau koneksi putus lalu coba lagi).
    public function simpanTransaksi(Request $request, array $d): array
    {
        $s = $this->wajibRole(['admin', 'kasir', 'supervisor']);
        $cfg = Pengaturan::baca();
        $kunciIdem = ! empty($d['req_id']) ? 'trx_'.substr((string) $d['req_id'], 0, 64) : '';

        if ($kunciIdem === '') {
            return $this->prosesTransaksi($s, $cfg, $d);
        }

        try {
            return Cache::lock($kunciIdem.'_kunci', 15)->block(10, function () use ($s, $cfg, $d, $kunciIdem) {
                $sudah = Cache::get($kunciIdem);
                if ($sudah !== null) {
                    return $sudah;
                }

                $hasil = $this->prosesTransaksi($s, $cfg, $d);
                Cache::put($kunciIdem, $hasil, 1800);

                return $hasil;
            });
        } catch (LockTimeoutException) {
            throw new \RuntimeException('Sistem sedang sibuk, coba lagi.');
        }
    }

    // Sama dengan simpanTransaksi di Kode.gs. Seluruh proses dalam satu transaksi database.
    private function prosesTransaksi(User $s, array $cfg, array $d): array
    {
        $items = is_array($d['items'] ?? null) ? $d['items'] : [];
        if (! $items) {
            throw new \RuntimeException('Keranjang masih kosong.');
        }

        return DB::transaction(function () use ($s, $cfg, $d, $items) {
            $waktu = now();
            $lines = [];
            $detail = [];
            $mutasi = [];
            $subtotal = 0;

            // Tahap 1: stok dan batch dikurangi per item, di dalam transaksi yang sama
            foreach ($items as $it) {
                $qty = (float) ($it['qty'] ?? 0);

                $p = DB::table('produk')
                    ->where('id_produk', (string) ($it['id_produk'] ?? ''))
                    ->lockForUpdate()
                    ->first();

                if (! $p || $p->status !== 'aktif') {
                    throw new \RuntimeException('Produk tidak tersedia untuk dijual.');
                }
                if ($qty <= 0) {
                    throw new \RuntimeException("Qty tidak valid untuk {$p->nama}.");
                }

                $sb = (float) $p->stok;
                if ($sb < $qty) {
                    throw new \RuntimeException("Stok {$p->nama} tidak cukup.");
                }

                $bagian = [];
                if ($p->ada_kedaluwarsa) {
                    $pool = DB::table('batch')
                        ->where('id_produk', $p->id_produk)
                        ->where('status', 'aktif')
                        ->where('qty_sisa', '>', 0)
                        ->orderBy('tanggal_kedaluwarsa')
                        ->lockForUpdate()
                        ->get();

                    $hidup = $pool->filter(fn ($b) => Waktu::sisaHari((string) $b->tanggal_kedaluwarsa) >= 0)->values();

                    if ($pool->isNotEmpty() && $hidup->isEmpty()) {
                        throw new \RuntimeException("{$p->nama} sudah kedaluwarsa dan tidak bisa dijual.");
                    }

                    // FEFO: ambil dari batch dengan tanggal kedaluwarsa paling dekat
                    $butuh = $qty;
                    foreach ($hidup as $b) {
                        if ($butuh <= 0) {
                            break;
                        }
                        $ambil = min($butuh, (float) $b->qty_sisa);
                        $sisa = (float) $b->qty_sisa - $ambil;

                        DB::table('batch')->where('id_batch', $b->id_batch)->update([
                            'qty_sisa' => $sisa,
                            'status' => $sisa <= 0 ? 'habis' : 'aktif',
                        ]);

                        $bagian[] = ['batch' => $b->id_batch, 'qty' => $ambil];
                        $butuh -= $ambil;
                    }

                    if ($butuh > 0) {
                        throw new \RuntimeException("Stok {$p->nama} tidak cukup untuk tanggal kedaluwarsa yang tersedia.");
                    }
                } else {
                    $bagian[] = ['batch' => null, 'qty' => $qty];
                }

                DB::table('produk')->where('id_produk', $p->id_produk)->update([
                    'stok' => $sb - $qty,
                    'updated_by' => $s->username,
                    'updated_at' => $waktu,
                ]);

                $hargaJual = (int) $p->harga_jual;
                $modal = (int) $p->harga_modal;
                $sisaSb = $sb;

                foreach ($bagian as $x) {
                    $sub = (int) round($x['qty'] * $hargaJual);
                    $subtotal += $sub;

                    $detail[] = [
                        'id_produk' => $p->id_produk,
                        'id_batch' => $x['batch'],
                        'qty' => $x['qty'],
                        'harga_jual' => $hargaJual,
                        'harga_modal' => $modal,
                        'subtotal' => $sub,
                    ];

                    $mutasi[] = [
                        'id_mutasi' => 'M'.strtolower(Str::random(8)),
                        'waktu' => $waktu,
                        'id_produk' => $p->id_produk,
                        'id_batch' => $x['batch'],
                        'jenis' => 'keluar_jual',
                        'qty' => -$x['qty'],
                        'stok_sebelum' => $sisaSb,
                        'stok_sesudah' => $sisaSb - $x['qty'],
                        'harga_modal' => $modal,
                        'id_user' => $s->id_user,
                        'keterangan' => '',
                    ];

                    $lines[] = [
                        'id_produk' => (string) $p->id_produk,
                        'kategori' => (string) $p->kategori,
                        'qty' => (float) $x['qty'],
                        'sub' => $sub,
                    ];
                    $sisaSb -= $x['qty'];
                }
            }

            // Tahap 2: diskon, promo, poin, dan total
            $promo = Promo::otomatis($lines, $subtotal);
            $diskonPromoProduk = (int) ($promo['diskon_produk'] ?? 0);
            $diskonPromo = (int) ($promo['diskon_struk'] ?? 0);
            $kodePromo = (string) ($promo['kode'] ?? '');
            $detail = $this->alokasikanDiskonPromoProduk($detail, $promo['diskon_per_produk'] ?? []);
            $subtotal = max(0, $subtotal - $diskonPromoProduk);
            $diskonRp = 0;

            $pelanggan = ! empty($d['hp']) ? Hp::cariPelanggan((string) $d['hp']) : null;

            $tukar = (int) ($d['tukar_poin'] ?? 0);
            $poinDipakai = 0;
            $potonganPoin = 0;
            if ($tukar > 0) {
                if (! $pelanggan) {
                    throw new \RuntimeException('Pilih pelanggan dulu untuk menukar poin.');
                }
                if ($tukar < $cfg['poin_minimal']) {
                    throw new \RuntimeException("Minimal penukaran {$cfg['poin_minimal']} poin.");
                }
                if ($tukar > (int) $pelanggan->poin) {
                    throw new \RuntimeException('Poin pelanggan tidak cukup.');
                }
                $poinDipakai = $tukar;
                $potonganPoin = $tukar * $cfg['nilai_poin'];
            }

            $total = max(0, $subtotal - $diskonRp - $diskonPromo - $potonganPoin);

            $metode = ($d['metode'] ?? '') !== '' ? (string) $d['metode'] : 'Tunai';
            $bayar = $metode === 'Tunai' ? (int) round((float) ($d['bayar'] ?? 0)) : $total;
            if ($bayar < $total) {
                throw new \RuntimeException('Uang diterima kurang dari total.');
            }
            $kembali = $bayar - $total;

            $poinDidapat = ! empty($d['hp']) ? intdiv($total, $cfg['poin_per_rupiah']) : 0;

            // Tahap 3: nomor struk dan penulisan data
            $noStruk = $this->nextNoStruk();

            $pelangganId = $pelanggan ? $pelanggan->id_pelanggan : '';
            if (! empty($d['hp']) && ! $pelanggan) {
                $pelangganId = 'C'.strtolower(Str::random(8));
                DB::table('pelanggan')->insert([
                    'id_pelanggan' => $pelangganId,
                    'nama' => 'Pelanggan '.$d['hp'],
                    'no_hp' => Hp::simpan((string) $d['hp']),
                    'poin' => 0,
                    'total_belanja' => 0,
                    'terakhir_belanja' => null,
                    'created_at' => $waktu,
                    'updated_at' => $waktu,
                ]);
            }

            $shift = $this->shiftAktif($s->id_user);

            DB::table('transaksi')->insert([
                'no_struk' => $noStruk,
                'waktu' => $waktu,
                'id_user' => $s->id_user,
                'id_pelanggan' => $pelangganId ?: null,
                'id_shift' => $shift?->id_shift,
                'subtotal' => $subtotal,
                'diskon' => $diskonRp,
                'diskon_promo' => $diskonPromo,
                'kode_promo' => $promo['promo_produk']['kode'] ?? null,
                'kode_promo_struk' => $promo['promo_struk']['kode'] ?? null,
                'poin_potongan' => $potonganPoin,
                'total' => $total,
                'bayar' => $bayar,
                'kembali' => $kembali,
                'metode' => $metode,
                'poin_didapat' => $poinDidapat,
                'poin_dipakai' => $poinDipakai,
                'status' => 'selesai',
                'alasan_void' => null,
                'void_oleh' => null,
                'created_at' => $waktu,
                'updated_at' => $waktu,
            ]);

            $detail = array_map(fn ($r) => $r + ['no_struk' => $noStruk], $detail);
            $mutasi = array_map(fn ($r) => $r + ['referensi' => $noStruk], $mutasi);
            DB::table('detail_transaksi')->insert($detail);
            DB::table('mutasi_stok')->insert($mutasi);

            $poinSaldo = 0;
            if ($pelangganId !== '') {
                $pr = DB::table('pelanggan')->where('id_pelanggan', $pelangganId)->lockForUpdate()->first();
                $poinSaldo = (int) $pr->poin - $poinDipakai + $poinDidapat;

                DB::table('pelanggan')->where('id_pelanggan', $pelangganId)->update([
                    'poin' => $poinSaldo,
                    'total_belanja' => (int) $pr->total_belanja + $total,
                    'terakhir_belanja' => now()->toDateString(),
                    'updated_at' => $waktu,
                ]);
            }

            $this->catat($s->id_user, 'transaksi', 'Transaksi', $noStruk);

            return [
                'no_struk' => $noStruk,
                'waktu' => $waktu->format('Y-m-d H:i'),
                'kasir' => (string) $s->nama,
                'subtotal' => $subtotal,
                'total' => $total,
                'kembali' => $kembali,
                'poin_didapat' => $poinDidapat,
                'poin_saldo' => $poinSaldo,
                'kode_promo' => $kodePromo,
                'nama_promo' => (string) ($promo['promo_struk']['nama'] ?? ''),
                'diskon_promo' => $diskonPromo,
                'diskon_produk' => $diskonPromoProduk,
                'diskon_per_produk' => $promo['diskon_per_produk'] ?? [],
            ];
        });
    }

    /**
     * Terapkan diskon produk pada nilai subtotal detail transaksi sebelum transaksi disimpan.
     *
     * @param  array<int, array{id_produk: string, id_batch: ?string, qty: float, harga_jual: int, harga_modal: int, subtotal: int}>  $detail
     * @param  array<string, int>  $diskonPerProduk
     * @return array<int, array{id_produk: string, id_batch: ?string, qty: float, harga_jual: int, harga_modal: int, subtotal: int}>
     */
    private function alokasikanDiskonPromoProduk(array $detail, array $diskonPerProduk): array
    {
        foreach ($diskonPerProduk as $idProduk => $diskonProduk) {
            $indeksDetail = [];
            $subtotalProduk = 0;

            foreach ($detail as $index => $baris) {
                if ((string) $baris['id_produk'] !== (string) $idProduk) {
                    continue;
                }

                $indeksDetail[] = $index;
                $subtotalProduk += (int) $baris['subtotal'];
            }

            if ($subtotalProduk <= 0 || $indeksDetail === []) {
                continue;
            }

            $sisaDiskon = min((int) $diskonProduk, $subtotalProduk);
            $jumlahBaris = count($indeksDetail);
            foreach ($indeksDetail as $urutan => $index) {
                $subtotalBaris = (int) $detail[$index]['subtotal'];
                $potongan = $urutan === $jumlahBaris - 1
                    ? $sisaDiskon
                    : (int) round($diskonProduk * $subtotalBaris / $subtotalProduk);
                $potongan = min($potongan, $sisaDiskon, $subtotalBaris);
                $detail[$index]['subtotal'] -= $potongan;
                $sisaDiskon -= $potongan;
            }
        }

        return $detail;
    }

    // Sama dengan nextNoStruk_ di Kode.gs. Nomor berurutan global, dikunci dengan baris pengaturan.
    private function nextNoStruk(): string
    {
        $row = DB::table('pengaturan')->where('kunci', 'no_struk_terakhir')->lockForUpdate()->first();
        $n = ((int) ($row->nilai ?? 0)) + 1;

        if ($row) {
            DB::table('pengaturan')->where('kunci', 'no_struk_terakhir')->update(['nilai' => (string) $n]);
        } else {
            DB::table('pengaturan')->insert(['kunci' => 'no_struk_terakhir', 'nilai' => (string) $n]);
        }

        return 'S'.now()->format('Ymd').'-'.str_pad((string) $n, 5, '0', STR_PAD_LEFT);
    }

    private function shiftAktif(string $idUser): ?object
    {
        return DB::table('shift')
            ->where('id_user', $idUser)
            ->whereNull('waktu_tutup')
            ->orderByDesc('waktu_buka')
            ->first();
    }

    private function kedaluwarsaTerdekat(string $idProduk): ?string
    {
        $t = DB::table('batch')
            ->where('id_produk', $idProduk)
            ->where('status', 'aktif')
            ->where('qty_sisa', '>', 0)
            ->whereNotNull('tanggal_kedaluwarsa')
            ->min('tanggal_kedaluwarsa');

        return $t ? (string) $t : null;
    }
}
