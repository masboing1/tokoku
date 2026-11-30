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
        // batch
        Schema::create('batch', function (Blueprint $table) {
            $table->string('id_batch', 20)->primary();
            $table->string('id_produk', 20)->index();
            $table->string('no_faktur', 30)->nullable();
            $table->date('tanggal_masuk');
            $table->date('tanggal_kedaluwarsa')->index();
            $table->decimal('qty_awal', 14, 3);
            $table->decimal('qty_sisa', 14, 3);
            $table->decimal('harga_beli', 15, 0);
            $table->string('status', 10)->default('aktif')->index(); // aktif | habis
            $table->foreign('id_produk')->references('id_produk')->on('produk');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('batch');
    }
};
