<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Support\Facades\DB;

abstract class Controller
{
    // Sama dengan requireRole_ di Kode.gs. Melempar RuntimeException agar pesannya tampil ke pengguna.
    protected function wajibRole(array $roles): User
    {
        $user = auth()->user();

        if (! $user || ! in_array($user->role, $roles, true)) {
            throw new \RuntimeException('Akses ditolak untuk peran ini.');
        }

        return $user;
    }

    protected function catat(?string $idUser, string $aksi, string $objek, string $detail): void
    {
        DB::table('log')->insert([
            'waktu' => now(),
            'id_user' => $idUser,
            'aksi' => $aksi,
            'objek' => $objek,
            'detail' => $detail,
        ]);
    }
}
