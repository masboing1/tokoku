<?php

namespace App\Http\Controllers;

use App\Support\Hp;
use App\Support\Pengaturan;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PelangganController extends Controller
{
    // Sama dengan listPelanggan di Kode.gs
    public function listPelanggan(Request $request, ?string $q = ''): array
{
    $this->wajibRole(['admin', 'kasir', 'supervisor']);

    $q = strtolower(trim((string) $q));
        $qHp = Hp::norm($q);

        $query = DB::table('pelanggan');
        if ($q !== '') {
            $query->where(function ($x) use ($q, $qHp) {
                $x->whereRaw('LOWER(nama) LIKE ?', ['%'.$q.'%']);
                if ($qHp !== '') {
                    $x->orWhere('no_hp', 'LIKE', '%'.$qHp.'%');
                }
            });
        }

        return $query->orderBy('nama')->limit(200)->get()
            ->map(function ($p) {
                $n = Hp::norm((string) $p->no_hp);

                return [
                    'id_pelanggan' => $p->id_pelanggan,
                    'nama' => $p->nama,
                    'no_hp' => $n !== '' ? '0'.$n : '',
                    'poin' => (int) $p->poin,
                    'total_belanja' => (int) $p->total_belanja,
                    'terakhir_belanja' => $p->terakhir_belanja
                        ? Carbon::parse($p->terakhir_belanja)->toDateString()
                        : '',
                ];
            })
            ->values()
            ->all();
    }

    // Sama dengan simpanPelanggan di Kode.gs. Hanya admin yang boleh mengubah data yang sudah ada.
    public function simpanPelanggan(Request $request, array $d): string
    {
        $user = $this->wajibRole(['admin', 'kasir', 'supervisor']);

        $idPelanggan = (string) ($d['id_pelanggan'] ?? '');
        if ($idPelanggan !== '' && $user->role !== 'admin') {
            throw new \RuntimeException('Hanya admin yang bisa mengubah data pelanggan.');
        }

        $nama = trim((string) ($d['nama'] ?? ''));
        $hp = Hp::norm((string) ($d['no_hp'] ?? ''));

        if ($nama === '') {
            throw new \RuntimeException('Nama pelanggan wajib diisi.');
        }
        if (strlen($hp) < 8) {
            throw new \RuntimeException('Nomor HP tidak valid.');
        }

        return DB::transaction(function () use ($user, $idPelanggan, $nama, $hp) {
            $dipakai = DB::table('pelanggan')
                ->whereIn('no_hp', ['0'.$hp, '62'.$hp, $hp])
                ->when($idPelanggan !== '', fn ($q) => $q->where('id_pelanggan', '!=', $idPelanggan))
                ->exists();
            if ($dipakai) {
                throw new \RuntimeException('Nomor HP sudah terdaftar atas nama lain.');
            }

            if ($idPelanggan !== '') {
                $ada = DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->lockForUpdate()->exists();
                if (! $ada) {
                    throw new \RuntimeException('Pelanggan tidak ditemukan.');
                }

                DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->update([
                    'nama' => $nama,
                    'no_hp' => '0'.$hp,
                    'updated_at' => now(),
                ]);
                $this->catat($user->id_user, 'ubah_pelanggan', 'Pelanggan', $idPelanggan);

                return $idPelanggan;
            }

            $id = 'C'.strtolower(Str::random(8));
            DB::table('pelanggan')->insert([
                'id_pelanggan' => $id,
                'nama' => $nama,
                'no_hp' => '0'.$hp,
                'poin' => 0,
                'total_belanja' => 0,
                'terakhir_belanja' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $this->catat($user->id_user, 'tambah_pelanggan', 'Pelanggan', $id);

            return $id;
        });
    }

    public function hapusPelanggan(Request $request, string $idPelanggan): bool
    {
        $user = $this->wajibRole(['admin']);

        return DB::transaction(function () use ($user, $idPelanggan) {
            $pelanggan = DB::table('pelanggan')
                ->where('id_pelanggan', $idPelanggan)
                ->lockForUpdate()
                ->first();

            if (! $pelanggan) {
                throw new \RuntimeException('Pelanggan tidak ditemukan.');
            }

            $jumlahTransaksi = DB::table('transaksi')
                ->where('id_pelanggan', $idPelanggan)
                ->count();

            if ($jumlahTransaksi > 0) {
                throw new \RuntimeException("Pelanggan memiliki {$jumlahTransaksi} riwayat transaksi sehingga tidak dapat dihapus. Data riwayat tetap dipertahankan.");
            }

            DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->delete();
            $this->catat($user->id_user, 'hapus_pelanggan', 'Pelanggan', $pelanggan->nama);

            return true;
        });
    }

    // Sama dengan cariPelanggan di Kode.gs. Mengembalikan null jika nomor belum terdaftar.
    public function cariPelanggan(Request $request, string $hp): ?array
    {
        $this->userLogin();

        $p = Hp::cariPelanggan($hp);
        if (! $p) {
            return null;
        }

        $min = Pengaturan::baca()['poin_minimal'];

        return [
            'id_pelanggan' => $p->id_pelanggan,
            'nama' => $p->nama,
            'poin' => (int) $p->poin,
            'bisa_tukar' => (int) $p->poin >= $min,
        ];
    }
}
