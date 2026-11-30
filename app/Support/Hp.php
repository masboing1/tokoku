<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class Hp
{
    // Sama dengan normHp_ di Kode.gs: buang 62 atau 0 di depan
    public static function norm(?string $hp): string
    {
        $d = preg_replace('/\D/', '', (string) $hp);

        if (str_starts_with($d, '62')) {
            return substr($d, 2);
        }
        if (str_starts_with($d, '0')) {
            return substr($d, 1);
        }

        return $d;
    }

    // Disimpan dengan awalan 0, sama dengan teksHp_ di Kode.gs
    public static function simpan(?string $hp): ?string
    {
        $n = self::norm($hp);

        return $n === '' ? null : '0'.$n;
    }

    // Mencari pelanggan dari nomor apa pun (08..., 628..., 8...)
    public static function cariPelanggan(?string $hp): ?object
    {
        $n = self::norm($hp);
        if ($n === '') {
            return null;
        }

        return DB::table('pelanggan')
            ->whereIn('no_hp', ['0'.$n, '62'.$n, $n])
            ->first();
    }
}
