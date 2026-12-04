<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request, string $username, string $password): array
    {
        $user = User::where('username', strtolower(trim($username)))
            ->where('status', 'aktif')
            ->first();

        if (! $user || ! $this->cocokkanPassword($user, $password)) {
            $this->catatLog(null, 'login_gagal', 'users', $username);
            throw new \RuntimeException('Username atau password salah.');
        }

        Auth::login($user);
        $request->session()->regenerate();
        $this->catatLog($user->id_user, 'login', 'users', $user->username);

        return ['user' => $this->profilUser($user)];
    }

    public function logout(Request $request): bool
    {
        $user = $request->user();
        if ($user) {
            $this->catatLog($user->id_user, 'logout', 'users', $user->username);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return true;
    }

    public function getProfil(Request $request): array
    {
        return $this->profilUser($request->user());
    }

    // Hash bcrypt dicek lebih dulu. Hash SHA-256 lama dari Spreadsheet
    // diverifikasi, lalu langsung diubah ke bcrypt jika cocok.
    private function cocokkanPassword(User $user, string $password): bool
    {
        if (str_starts_with($user->hash_password, '$2y$')) {
            return Hash::check($password, $user->hash_password);
        }

        if (! $user->salt) {
            return false;
        }

        $cocok = hash_equals($user->hash_password, hash('sha256', $user->salt.$password));

        if ($cocok) {
            $user->forceFill([
                'hash_password' => Hash::make($password),
                'salt' => null,
            ])->save();
        }

        return $cocok;
    }

    private function catatLog(?string $idUser, string $aksi, string $objek, string $detail): void
    {
        DB::table('log')->insert([
            'waktu' => now(),
            'id_user' => $idUser,
            'aksi' => $aksi,
            'objek' => $objek,
            'detail' => $detail,
        ]);
    }

    private function profilUser(User $user): array
    {
        return [
            'id_user' => $user->id_user,
            'username' => $user->username,
            'nama' => $user->nama,
            'role' => $user->role,
            'foto_url' => $this->urlGambarPublik($user->foto_url),
            'wajib_ganti' => (bool) $user->wajib_ganti_password,
        ];
    }
}
