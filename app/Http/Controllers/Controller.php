<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

abstract class Controller
{
    protected const MAKS_GAMBAR_BYTE = 512000; // 500 KB, sama dengan GAMBAR_MAKS_BYTE di Kode.gs

    // User yang sedang login. Jika belum login, sesi dianggap habis.
    protected function userLogin(): User
    {
        $user = auth()->user();
        if (! $user) {
            throw new AuthenticationException;
        }

        return $user;
    }

    // Sama dengan requireRole_ di Kode.gs. Melempar RuntimeException agar pesannya tampil di browser.
    protected function wajibRole(array $roles): User
    {
        $user = $this->userLogin();
        if (! in_array($user->role, $roles, true)) {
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

    // Menyimpan gambar PNG atau JPG ke storage/app/public/<folder>, lalu mengembalikan URL publik
    protected function simpanGambar(string $base64, string $mime, string $folder, string $prefix): string
    {
        $ext = match ($mime) {
            'image/png' => 'png',
            'image/jpeg' => 'jpg',
            default => throw new \RuntimeException('Format gambar harus PNG atau JPG.'),
        };

        $bytes = base64_decode($base64, true);
        if ($bytes === false || $bytes === '') {
            throw new \RuntimeException('Berkas gambar kosong.');
        }
        if (strlen($bytes) > self::MAKS_GAMBAR_BYTE) {
            throw new \RuntimeException('Ukuran gambar maksimal 500 KB.');
        }

        // Jangan percaya tipe berkas dari browser, periksa isi aslinya
        $asli = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
        if (! in_array($asli, ['image/png', 'image/jpeg'], true)) {
            throw new \RuntimeException('Berkas bukan gambar PNG atau JPG yang valid.');
        }

        $path = $folder.'/'.$prefix.'-'.Str::lower(Str::random(8)).'.'.$ext;
        if (! Storage::disk('public')->put($path, $bytes)) {
            throw new \RuntimeException('Gambar gagal disimpan. Periksa izin folder storage/app/public.');
        }

        return url('storage/'.$path);
    }
}
