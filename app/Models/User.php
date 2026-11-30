<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $table = 'users';
    protected $primaryKey = 'id_user';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id_user', 'username', 'hash_password', 'salt', 'nama',
        'role', 'status', 'foto_url', 'wajib_ganti_password',
    ];

    protected $hidden = ['hash_password', 'salt'];

    protected $casts = [
        'wajib_ganti_password' => 'boolean',
    ];

    // Laravel memakai nilai dari method ini saat memverifikasi password
    public function getAuthPassword()
    {
        return $this->hash_password;
    }
}
