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
        // opname_detail
        Schema::create('opname_detail', function (Blueprint $table) {
            $table->id();
            $table->string('id_opname', 20);
            $table->string('id_produk', 20);
            $table->decimal('stok_sistem', 14, 3);
            $table->decimal('stok_fisik', 14, 3)->nullable();
            $table->decimal('selisih', 14, 3)->nullable();
            $table->decimal('nilai_selisih', 15, 0)->nullable();
            $table->unique(['id_opname', 'id_produk']);
            $table->foreign('id_opname')->references('id_opname')->on('opname')->cascadeOnDelete();
            $table->foreign('id_produk')->references('id_produk')->on('produk');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('opname_detail');
    }
};
