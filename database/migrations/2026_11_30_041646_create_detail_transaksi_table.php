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
        // detail_transaksi
        Schema::create('detail_transaksi', function (Blueprint $table) {
            $table->id();
            $table->string('no_struk', 30)->index();
            $table->string('id_produk', 20);
            $table->string('id_batch', 20)->nullable();
            $table->decimal('qty', 14, 3);
            $table->decimal('harga_jual', 15, 0);
            $table->decimal('harga_modal', 15, 0);
            $table->decimal('subtotal', 15, 0);
            $table->foreign('no_struk')->references('no_struk')->on('transaksi')->cascadeOnDelete();
            $table->foreign('id_produk')->references('id_produk')->on('produk');
            $table->foreign('id_batch')->references('id_batch')->on('batch')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('detail_transaksi');
    }
};
