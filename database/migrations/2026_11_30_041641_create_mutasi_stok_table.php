<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // mutasi_stok (immutable: jangan pernah di-update atau di-delete dari kode)
        Schema::create('mutasi_stok', function (Blueprint $table) {
            $table->string('id_mutasi', 20)->primary();
            $table->dateTime('waktu')->index();
            $table->string('id_produk', 20);
            $table->string('id_batch', 20)->nullable();
            $table->string('jenis', 30)->index();
            $table->decimal('qty', 14, 3); // positif atau negatif
            $table->decimal('stok_sebelum', 14, 3);
            $table->decimal('stok_sesudah', 14, 3);
            $table->string('referensi', 60)->nullable()->index();
            $table->decimal('harga_modal', 15, 0)->default(0);
            $table->string('id_user', 20);
            $table->text('keterangan')->nullable();
            $table->index(['id_produk', 'waktu']);
            $table->foreign('id_produk')->references('id_produk')->on('produk');
            $table->foreign('id_batch')->references('id_batch')->on('batch')->nullOnDelete();
            $table->foreign('id_user')->references('id_user')->on('users');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('mutasi_stok');
    }
};
