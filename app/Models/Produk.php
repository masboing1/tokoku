<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Produk extends Model
{
    protected $table = 'produk';
    protected $primaryKey = 'id_produk';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id_produk', 'barcode', 'jenis_kode', 'nama', 'kategori', 'satuan',
        'ada_kedaluwarsa', 'harga_jual', 'harga_modal', 'stok', 'stok_minimum',
        'status', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'ada_kedaluwarsa' => 'boolean',
        'harga_jual' => 'integer',
        'harga_modal' => 'integer',
        'stok' => 'float',
        'stok_minimum' => 'float',
    ];
}
