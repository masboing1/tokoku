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
        // pembelian_detail
        Schema::create('pembelian_detail', function (Blueprint $table) {
            $table->id();
            $table->string('no_faktur', 30)->index();
            $table->string('id_produk', 20)->nullable(); // kosong untuk produk baru di draft
            $table->string('barcode', 60)->nullable();
            $table->string('nama', 200);
            $table->string('satuan', 20)->default('pcs');
            $table->string('kategori', 40)->nullable();
            $table->boolean('ada_kedaluwarsa')->default(false);
            $table->decimal('qty', 14, 3);
            $table->decimal('harga_beli', 15, 0);
            $table->date('tanggal_kedaluwarsa')->nullable();
            $table->decimal('subtotal', 15, 0);
            $table->foreign('no_faktur')->references('no_faktur')->on('pembelian')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pembelian_detail');
    }
};
