<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserController extends Controller
{
    private const ROLE = ['admin', 'kasir', 'supervisor', 'pemilik'];

    // Sama dengan listUsers di Kode.gs
    public function listUsers(Request $request): array
    {
        $this->wajibRole(['admin']);

        return User::orderBy('nama')->get()
            ->map(fn ($u) => [
                'id_user' => $u->id_user,
                'username' => $u->username,
                'nama' => $u->nama,
                'role' => $u->role,
                'status' => $u->status,
                'foto_url' => $this->urlGambarPublik($u->foto_url),
                'dibuat_pada' => $u->created_at?->format('Y-m-d H:i:s') ?? '',
                'wajib_ganti' => (bool) $u->wajib_ganti_password,
            ])
            ->values()
            ->all();
    }

    // Sama dengan simpanUser di Kode.gs: tambah user baru (password sementara) atau ubah nama, username, role
    public function simpanUser(Request $request, array $d): string
    {
        $admin = $this->wajibRole(['admin']);

        $nama = trim(preg_replace('/\s+/', ' ', (string) ($d['nama'] ?? '')));
        $username = strtolower(trim((string) ($d['username'] ?? '')));
        $role = (string) ($d['role'] ?? '');
        $idUser = (string) ($d['id_user'] ?? '');

        if ($nama === '') {
            throw new \RuntimeException('Nama wajib diisi.');
        }
        if (! preg_match('/^[a-z0-9._]{3,20}$/', $username)) {
            throw new \RuntimeException('Username 3 sampai 20 karakter: huruf kecil, angka, titik, atau garis bawah.');
        }
        if (! in_array($role, self::ROLE, true)) {
            throw new \RuntimeException('Role tidak valid.');
        }

        return DB::transaction(function () use ($admin, $d, $nama, $username, $role, $idUser) {
            $duplikat = User::whereRaw('LOWER(username) = ?', [$username])
                ->when($idUser !== '', fn ($q) => $q->where('id_user', '!=', $idUser))
                ->exists();
            if ($duplikat) {
                throw new \RuntimeException('Username sudah dipakai.');
            }

            if ($idUser !== '') {
                $u = User::where('id_user', $idUser)->lockForUpdate()->first();
                if (! $u) {
                    throw new \RuntimeException('User tidak ditemukan.');
                }
                if ($u->role === 'admin' && $role !== 'admin' && $this->adminAktifLain($u->id_user) === 0) {
                    throw new \RuntimeException('Tidak bisa mengubah role: harus ada minimal satu admin aktif.');
                }

                $u->forceFill(['nama' => $nama, 'username' => $username, 'role' => $role])->save();
                $this->catat($admin->id_user, 'ubah_user', 'Users', $username);

                return $u->id_user;
            }

            $pw = (string) ($d['password'] ?? '');
            if (mb_strlen($pw) < 6) {
                throw new \RuntimeException('Password sementara minimal 6 karakter.');
            }

            $id = 'U'.strtolower(Str::random(8));
            User::create([
                'id_user' => $id,
                'username' => $username,
                'hash_password' => Hash::make($pw),
                'salt' => null,
                'nama' => $nama,
                'role' => $role,
                'status' => 'aktif',
                'foto_url' => '',
                'wajib_ganti_password' => true,
            ]);
            $this->catat($admin->id_user, 'tambah_user', 'Users', $username);

            return $id;
        });
    }

    // Sama dengan resetPasswordUser di Kode.gs. User wajib mengganti password, dan sesinya dihentikan.
    public function resetPasswordUser(Request $request, string $idUser, string $passwordSementara): bool
    {
        $admin = $this->wajibRole(['admin']);

        if ($idUser === $admin->id_user) {
            throw new \RuntimeException('Untuk password sendiri, gunakan menu Ganti password.');
        }
        if (mb_strlen($passwordSementara) < 6) {
            throw new \RuntimeException('Password sementara minimal 6 karakter.');
        }

        return DB::transaction(function () use ($admin, $idUser, $passwordSementara) {
            $u = User::where('id_user', $idUser)->lockForUpdate()->first();
            if (! $u) {
                throw new \RuntimeException('User tidak ditemukan.');
            }

            $u->forceFill([
                'hash_password' => Hash::make($passwordSementara),
                'salt' => null,
                'wajib_ganti_password' => true,
            ])->save();

            $this->hentikanSesi($u->id_user);
            $this->catat($admin->id_user, 'reset_password', 'Users', $u->username);

            return true;
        });
    }

    // Sama dengan ubahStatusUser di Kode.gs. Nonaktif langsung menghentikan sesi user.
    public function ubahStatusUser(Request $request, string $idUser, string $status): bool
    {
        $admin = $this->wajibRole(['admin']);

        if (! in_array($status, ['aktif', 'nonaktif'], true)) {
            throw new \RuntimeException('Status tidak valid.');
        }

        return DB::transaction(function () use ($admin, $idUser, $status) {
            $u = User::where('id_user', $idUser)->lockForUpdate()->first();
            if (! $u) {
                throw new \RuntimeException('User tidak ditemukan.');
            }

            if ($status === 'nonaktif') {
                if ($u->id_user === $admin->id_user) {
                    throw new \RuntimeException('Anda tidak bisa menonaktifkan akun sendiri.');
                }
                if ($u->role === 'admin' && $u->status === 'aktif' && $this->adminAktifLain($u->id_user) === 0) {
                    throw new \RuntimeException('Tidak bisa dinonaktifkan: harus ada minimal satu admin aktif.');
                }
            }

            $u->forceFill(['status' => $status])->save();
            if ($status === 'nonaktif') {
                $this->hentikanSesi($u->id_user);
            }

            $this->catat(
                $admin->id_user,
                $status === 'aktif' ? 'aktifkan_user' : 'nonaktifkan_user',
                'Users',
                $u->username
            );

            return true;
        });
    }

    public function hapusUser(Request $request, string $idUser): bool
    {
        $admin = $this->wajibRole(['admin']);

        if ($idUser === $admin->id_user) {
            throw new \RuntimeException('Anda tidak bisa menghapus akun sendiri.');
        }

        return DB::transaction(function () use ($admin, $idUser) {
            $user = User::where('id_user', $idUser)->lockForUpdate()->first();
            if (! $user) {
                throw new \RuntimeException('User tidak ditemukan.');
            }

            $referensi = [
                DB::table('pembelian')->where('id_user', $idUser)->exists(),
                DB::table('transaksi')->where('id_user', $idUser)->exists(),
                DB::table('shift')->where('id_user', $idUser)->exists(),
                DB::table('mutasi_stok')->where('id_user', $idUser)->exists(),
                DB::table('opname')->where('id_user', $idUser)->exists(),
                DB::table('opname')->where('id_penyetuju', $idUser)->exists(),
                DB::table('biaya')->where('id_user', $idUser)->exists(),
                DB::table('log')->where('id_user', $idUser)->exists(),
            ];

            if (in_array(true, $referensi, true)) {
                throw new \RuntimeException('User sudah tercatat dalam aktivitas sehingga tidak dapat dihapus. Nonaktifkan akun untuk menghentikan akses tanpa menghapus riwayat.');
            }

            if ($user->role === 'admin' && $user->status === 'aktif' && $this->adminAktifLain($user->id_user) === 0) {
                throw new \RuntimeException('Tidak bisa menghapus admin terakhir yang aktif.');
            }

            DB::table('sessions')->where('user_id', $user->id_user)->delete();
            $user->tokens()->delete();
            $user->delete();

            $this->catat($admin->id_user, 'hapus_user', 'Users', $user->username);

            return true;
        });
    }

    // Jumlah admin aktif selain user tertentu
    private function adminAktifLain(string $idKecuali): int
    {
        return User::where('role', 'admin')
            ->where('status', 'aktif')
            ->where('id_user', '!=', $idKecuali)
            ->count();
    }

    // Menghapus semua sesi milik user. Tabel sessions dibuat dari migrasi bawaan Laravel.
    private function hentikanSesi(string $idUser): void
    {
        DB::table('sessions')->where('user_id', $idUser)->delete();
    }
}
