<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OpnameController extends Controller
{
    // Sama dengan listOpname di Kode.gs
    public function listOpname(Request $request): array
    {
        $this->wajibRole(['admin', 'supervisor', 'pemilik']);

        return DB::table('opname')
            ->orderByDesc('id_opname')
            ->get()
            ->map(fn ($o) => [
                'id_opname' => $o->id_opname,
                'tanggal' => (string) $o->tanggal,
                'kategori' => (string) $o->kategori,
                'status' => $o->status,
                'total_selisih_qty' => (float) $o->total_selisih_qty,
                'total_selisih_nilai' => (int) $o->total_selisih_nilai,
            ])
            ->values()
            ->all();
    }

    // Sama dengan mulaiOpname di Kode.gs. Stok sistem diambil saat opname dibuat.
    public function mulaiOpname(Request $request, string $kategori = ''): string
    {
        $user = $this->wajibRole(['admin', 'supervisor']);
        $kat = trim($kategori);

        return DB::transaction(function () use ($user, $kat) {
            $produk = DB::table('produk')
                ->where('status', 'aktif')
                ->when($kat !== '', fn ($q) => $q->where('kategori', $kat))
                ->get();

            if ($produk->isEmpty()) {
                throw new \RuntimeException('Tidak ada produk aktif untuk diopname.');
            }

            $masihBerjalan = DB::table('opname')
                ->where('status', '!=', 'final')
                ->where('kategori', $kat)
                ->exists();
            if ($masihBerjalan) {
                throw new \RuntimeException('Masih ada opname yang belum selesai untuk kategori ini.');
            }

            $id = $this->nomorOpname(now()->format('Ym'));

            DB::table('opname')->insert([
                'id_opname' => $id,
                'tanggal' => now()->toDateString(),
                'kategori' => $kat,
                'id_user' => $user->id_user,
                'status' => 'draft',
                'total_selisih_qty' => 0,
                'total_selisih_nilai' => 0,
                'id_penyetuju' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('opname_detail')->insert($produk->map(fn ($p) => [
                'id_opname' => $id,
                'id_produk' => $p->id_produk,
                'stok_sistem' => (float) $p->stok,
                'stok_fisik' => null,
                'selisih' => null,
                'nilai_selisih' => null,
            ])->all());

            $this->catat($user->id_user, 'mulai_opname', 'Opname', $id);

            return $id;
        });
    }

    // Sama dengan getOpname di Kode.gs
    public function getOpname(Request $request, string $id): array
    {
        $this->wajibRole(['admin', 'supervisor', 'pemilik']);

        $o = DB::table('opname')->where('id_opname', $id)->first();
        if (! $o) {
            throw new \RuntimeException('Opname tidak ditemukan.');
        }

        $detail = DB::table('opname_detail as d')
            ->join('produk as p', 'p.id_produk', '=', 'd.id_produk')
            ->where('d.id_opname', $id)
            ->get(['d.id_produk', 'd.stok_sistem', 'd.stok_fisik', 'd.selisih', 'p.nama', 'p.satuan', 'p.kategori', 'p.harga_modal'])
            ->sortBy('nama', SORT_NATURAL | SORT_FLAG_CASE)
            ->values()
            ->map(fn ($d) => [
                'id_produk' => $d->id_produk,
                'nama' => $d->nama,
                'satuan' => (string) $d->satuan,
                'kategori' => (string) $d->kategori,
                'harga_modal' => (int) $d->harga_modal,
                'stok_sistem' => (float) $d->stok_sistem,
                'stok_fisik' => $d->stok_fisik === null ? null : (float) $d->stok_fisik,
                'selisih' => $d->selisih === null ? null : (float) $d->selisih,
            ])
            ->all();

        return [
            'id_opname' => $o->id_opname,
            'tanggal' => (string) $o->tanggal,
            'kategori' => (string) $o->kategori,
            'status' => $o->status,
            'total_selisih_qty' => (float) $o->total_selisih_qty,
            'total_selisih_nilai' => (int) $o->total_selisih_nilai,
            'detail' => $detail,
        ];
    }

    // Sama dengan simpanOpnameFisik di Kode.gs. Baris kosong berarti belum dihitung.
    public function simpanOpnameFisik(Request $request, string $id, array $rows): bool
    {
        $user = $this->wajibRole(['admin', 'supervisor']);

        return DB::transaction(function () use ($user, $id, $rows) {
            $o = DB::table('opname')->where('id_opname', $id)->lockForUpdate()->first();
            if (! $o) {
                throw new \RuntimeException('Opname tidak ditemukan.');
            }
            if ($o->status !== 'draft') {
                throw new \RuntimeException('Opname ini sudah difinalisasi.');
            }

            $detail = DB::table('opname_detail')->where('id_opname', $id)->get()->keyBy('id_produk');
            $produk = DB::table('produk')->whereIn('id_produk', $detail->keys())->get()->keyBy('id_produk');

            foreach ($rows as $r) {
                $idProduk = (string) ($r['id_produk'] ?? '');
                $d = $detail->get($idProduk);
                if (! $d) {
                    continue;
                }

                $raw = $r['stok_fisik'] ?? null;
                if ($raw === '' || $raw === null) {
                    DB::table('opname_detail')->where('id', $d->id)->update([
                        'stok_fisik' => null,
                        'selisih' => null,
                        'nilai_selisih' => null,
                    ]);
                    continue;
                }

                $fisik = (float) $raw;
                if ($fisik < 0) {
                    throw new \RuntimeException('Stok fisik tidak boleh negatif.');
                }

                $selisih = $fisik - (float) $d->stok_sistem;
                $hargaModal = (float) ($produk->get($idProduk)->harga_modal ?? 0);

                DB::table('opname_detail')->where('id', $d->id)->update([
                    'stok_fisik' => $fisik,
                    'selisih' => $selisih,
                    'nilai_selisih' => (int) round($selisih * $hargaModal),
                ]);
            }

            $this->hitungTotal($id);
            $this->catat($user->id_user, 'hitung_opname', 'Opname', $id);

            return true;
        });
    }

    // Sama dengan finalisasiOpname di Kode.gs. Selisih di atas batas menunggu pemilik.
    public function finalisasiOpname(Request $request, string $id): array
    {
        $user = $this->wajibRole(['admin', 'supervisor']);

        return DB::transaction(function () use ($user, $id) {
            $o = DB::table('opname')->where('id_opname', $id)->lockForUpdate()->first();
            if (! $o) {
                throw new \RuntimeException('Opname tidak ditemukan.');
            }
            if ($o->status !== 'draft') {
                throw new \RuntimeException('Opname ini sudah diproses.');
            }

            $det = DB::table('opname_detail')->where('id_opname', $id)->get();
            if ($det->contains(fn ($d) => $d->stok_fisik === null)) {
                throw new \RuntimeException('Isi stok fisik semua produk sebelum finalisasi.');
            }

            $batas = (int) (DB::table('pengaturan')->where('kunci', 'selisih_opname_maks_unit')->value('nilai') ?: 10);
            $butuhPemilik = $det->contains(fn ($d) => abs((float) $d->selisih) > $batas);

            if ($butuhPemilik) {
                DB::table('opname')->where('id_opname', $id)->update(['status' => 'menunggu_pemilik']);
                $this->catat($user->id_user, 'opname_menunggu_pemilik', 'Opname', $id);

                return ['status' => 'menunggu_pemilik'];
            }

            $this->terapkan($o, $det, $user, null);

            return ['status' => 'final'];
        });
    }

    // Sama dengan setujuiOpname di Kode.gs. Hanya pemilik.
    public function setujuiOpname(Request $request, string $id): bool
    {
        $user = $this->wajibRole(['pemilik']);

        return DB::transaction(function () use ($user, $id) {
            $o = DB::table('opname')->where('id_opname', $id)->lockForUpdate()->first();
            if (! $o) {
                throw new \RuntimeException('Opname tidak ditemukan.');
            }
            if ($o->status !== 'menunggu_pemilik') {
                throw new \RuntimeException('Opname ini tidak menunggu persetujuan.');
            }

            $det = DB::table('opname_detail')->where('id_opname', $id)->get();
            $this->terapkan($o, $det, $user, $user->id_user);

            return true;
        });
    }

    // Sama dengan terapkanOpname_ di Kode.gs. Menyesuaikan stok, batch (FEFO), dan menulis mutasi penyesuaian.
    private function terapkan(object $o, Collection $det, User $user, ?string $idPenyetuju): void
    {
        $waktu = now();

        foreach ($det as $d) {
            $selisih = (float) $d->selisih;
            if ($selisih == 0) {
                continue;
            }

            $p = DB::table('produk')->where('id_produk', $d->id_produk)->lockForUpdate()->first();
            if (! $p) {
                continue;
            }

            $sb = (float) $p->stok;
            $sa = $sb + $selisih;
            $idBatch = null;

            if ((bool) $p->ada_kedaluwarsa) {
                $pool = DB::table('batch')
                    ->where('id_produk', $p->id_produk)
                    ->where('status', 'aktif')
                    ->where('qty_sisa', '>', 0)
                    ->orderBy('tanggal_kedaluwarsa')
                    ->lockForUpdate()
                    ->get();

                if ($selisih < 0) {
                    // Selisih kurang: kurangi batch paling dekat kedaluwarsa dulu
                    $butuh = -$selisih;
                    foreach ($pool as $b) {
                        if ($butuh <= 0) {
                            break;
                        }
                        $ambil = min($butuh, (float) $b->qty_sisa);
                        $sisa = (float) $b->qty_sisa - $ambil;

                        DB::table('batch')->where('id_batch', $b->id_batch)->update([
                            'qty_sisa' => $sisa,
                            'status' => $sisa <= 0 ? 'habis' : 'aktif',
                        ]);

                        $butuh -= $ambil;
                        $idBatch ??= $b->id_batch;
                    }

                    if ($butuh > 0) {
                        throw new \RuntimeException("Batch {$p->nama} tidak mencukupi untuk penyesuaian.");
                    }
                } else {
                    // Selisih lebih: tambahkan ke batch dengan tanggal kedaluwarsa terjauh
                    $b = $pool->last();
                    if (! $b) {
                        throw new \RuntimeException("Tidak ada batch aktif untuk {$p->nama}. Catat lewat pembelian dulu.");
                    }

                    DB::table('batch')->where('id_batch', $b->id_batch)->update([
                        'qty_sisa' => (float) $b->qty_sisa + $selisih,
                        'status' => 'aktif',
                    ]);
                    $idBatch = $b->id_batch;
                }
            }

            DB::table('produk')->where('id_produk', $p->id_produk)->update([
                'stok' => $sa,
                'updated_by' => $user->username,
                'updated_at' => $waktu,
            ]);

            DB::table('mutasi_stok')->insert([
                'id_mutasi' => 'M'.strtolower(Str::random(8)),
                'waktu' => $waktu,
                'id_produk' => $p->id_produk,
                'id_batch' => $idBatch,
                'jenis' => 'penyesuaian',
                'qty' => $selisih,
                'stok_sebelum' => $sb,
                'stok_sesudah' => $sa,
                'referensi' => $o->id_opname,
                'harga_modal' => (int) $p->harga_modal,
                'id_user' => $user->id_user,
                'keterangan' => 'Stok opname',
            ]);
        }

        DB::table('opname')->where('id_opname', $o->id_opname)->update([
            'status' => 'final',
            'id_penyetuju' => $idPenyetuju,
            'updated_at' => $waktu,
        ]);

        $this->catat($user->id_user, 'finalisasi_opname', 'Opname', $o->id_opname);
    }

    // Menghitung ulang total selisih dari detail. Sama dengan hitungTotalOpname_ di Kode.gs
    private function hitungTotal(string $id): void
    {
        $det = DB::table('opname_detail')->where('id_opname', $id)->get();

        DB::table('opname')->where('id_opname', $id)->update([
            'total_selisih_qty' => $det->sum(fn ($d) => (float) $d->selisih),
            'total_selisih_nilai' => $det->sum(fn ($d) => (int) $d->nilai_selisih),
            'updated_at' => now(),
        ]);
    }

    // Format OPN-YYYYMM-NN, sama dengan opnameNomor_ di Kode.gs
    private function nomorOpname(string $ym): string
    {
        $n = DB::table('opname')->where('id_opname', 'like', 'OPN-'.$ym.'%')->count() + 1;

        return 'OPN-'.$ym.'-'.str_pad((string) $n, 2, '0', STR_PAD_LEFT);
    }
}
