<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class ProfilController extends Controller
{
    // Sama dengan gantiPassword di Kode.gs, ditambah pemeriksaan password lama.
    // Password lama wajib cocok sebelum password baru disimpan.
    public function gantiPassword(Request $request, string $passwordLama, string $passwordBaru): bool
    {
        $user = $this->userLogin();

        if (mb_strlen($passwordBaru) < 6) {
            throw new \RuntimeException('Password baru minimal 6 karakter.');
        }
        if ($passwordBaru === $passwordLama) {
            throw new \RuntimeException('Password baru harus berbeda dari password lama.');
        }
        if (! $this->cocokkanPasswordLama($user, $passwordLama)) {
            $this->catat($user->id_user, 'ganti_password_gagal', 'Users', $user->username);
            throw new \RuntimeException('Password lama salah.');
        }

        $user->forceFill([
            'hash_password' => Hash::make($passwordBaru),
            'salt' => null,
            'wajib_ganti_password' => false,
        ])->save();

        $this->catat($user->id_user, 'ganti_password', 'Users', $user->username);

        return true;
    }

    // Sama dengan uploadFotoProfil di Kode.gs. User mengganti fotonya sendiri, admin boleh mengganti foto user lain.
    public function uploadFotoProfil(Request $request, string $base64, string $mime, ?string $idTarget = null): string
    {
        $user = $this->userLogin();

        $target = $user;
        if ($idTarget && $idTarget !== $user->id_user) {
            $this->wajibRole(['admin']);
            $target = User::find($idTarget);
            if (! $target) {
                throw new \RuntimeException('User tidak ditemukan.');
            }
        }

        $path = $this->simpanGambar($base64, $mime, 'foto', 'foto-'.$target->id_user);

        $target->forceFill(['foto_url' => $path])->save();
        $this->catat($user->id_user, 'ubah_foto', 'Users', $target->username);

        return $this->urlGambarPublik($path);
    }

    // Password lama dicek dengan bcrypt, atau SHA-256 lama jika akun belum pernah diganti sejak migrasi
    private function cocokkanPasswordLama(User $user, string $password): bool
    {
        $hash = (string) $user->hash_password;

        if (str_starts_with($hash, '$2y$')) {
            return Hash::check($password, $hash);
        }

        if (! $user->salt) {
            return false;
        }

        return hash_equals($hash, hash('sha256', $user->salt.$password));
    }
}
