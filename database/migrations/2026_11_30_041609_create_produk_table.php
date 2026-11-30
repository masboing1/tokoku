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
        // produk
        Schema::create('produk', function (Blueprint $table) {
            $table->string('id_produk', 20)->primary();
            $table->string('barcode', 60)->unique();
            $table->string('jenis_kode', 10); // pabrik | internal
            $table->string('nama', 200)->index();
            $table->string('kategori', 40)->nullable()->index();
            $table->string('satuan', 20)->default('pcs');
            $table->boolean('ada_kedaluwarsa')->default(false);
            $table->decimal('harga_jual', 15, 0)->default(0);
            $table->decimal('harga_modal', 15, 0)->default(0);
            $table->decimal('stok', 14, 3)->default(0);
            $table->decimal('stok_minimum', 14, 3)->default(0);
            $table->string('status', 10)->default('draft')->index();
            $table->string('created_by', 50)->nullable();
            $table->string('updated_by', 50)->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('produk');
    }
};
