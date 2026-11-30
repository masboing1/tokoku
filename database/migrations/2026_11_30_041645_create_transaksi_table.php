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
        // transaksi
        Schema::create('transaksi', function (Blueprint $table) {
            $table->string('no_struk', 30)->primary();
            $table->dateTime('waktu')->index();
            $table->string('id_user', 20);
            $table->string('id_pelanggan', 20)->nullable();
            $table->string('id_shift', 20)->nullable();
            $table->decimal('subtotal', 15, 0);
            $table->decimal('diskon', 15, 0)->default(0);
            $table->decimal('diskon_promo', 15, 0)->default(0);
            $table->string('kode_promo', 40)->nullable();
            $table->decimal('poin_potongan', 15, 0)->default(0);
            $table->decimal('total', 15, 0);
            $table->decimal('bayar', 15, 0);
            $table->decimal('kembali', 15, 0)->default(0);
            $table->string('metode', 20);
            $table->integer('poin_didapat')->default(0);
            $table->integer('poin_dipakai')->default(0);
            $table->string('status', 10)->default('selesai')->index(); // selesai | void
            $table->text('alasan_void')->nullable();
            $table->string('void_oleh', 50)->nullable();
            $table->timestamps();
            $table->index(['id_user', 'waktu']);
            $table->foreign('id_user')->references('id_user')->on('users');
            $table->foreign('id_pelanggan')->references('id_pelanggan')->on('pelanggan')->nullOnDelete();
            $table->foreign('id_shift')->references('id_shift')->on('shift')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transaksi');
    }
};
