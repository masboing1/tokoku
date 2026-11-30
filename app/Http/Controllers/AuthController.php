<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('username', strtolower(trim($data['username'])))
            ->where('status', 'aktif')
            ->first();

        if (! $user || ! $this->cocokkanPassword($user, $data['password'])) {
            $this->catatLog(null, 'login_gagal', 'users', $data['username']);
            throw ValidationException::withMessages([
                'username' => ['Username atau password salah.'],
            ]);
        }

        Auth::login($user);
        $request->session()->regenerate();
        $this->catatLog($user->id_user, 'login', 'users', $user->username);

        return response()->json(['user' => $this->profilUser($user)]);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $this->profilUser($request->user())]);
    }

    public function logout(Request $request)
    {
        $user = $request->user();
        $this->catatLog($user->id_user, 'logout', 'users', $user->username);

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['ok' => true]);
    }

    // Hash bcrypt untuk user baru. Hash SHA-256 lama dari Spreadsheet
    // diverifikasi dulu, lalu langsung diubah ke bcrypt jika cocok.
    private function cocokkanPassword(User $user, string $password): bool
    {
        if (str_starts_with($user->hash_password, '$2y$')) {
            return Hash::check($password, $user->hash_password);
        }

        if (! $user->salt) {
            return false;
        }

        $cocok = hash_equals($user->hash_password, hash('sha256', $user->salt . $password));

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
            'foto_url' => $user->foto_url,
            'wajib_ganti' => (bool) $user->wajib_ganti_password,
        ];
    }
}
