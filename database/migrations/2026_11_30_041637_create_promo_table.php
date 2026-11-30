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
        // promo
        Schema::create('promo', function (Blueprint $table) {
            $table->string('id_promo', 20)->primary();
            $table->string('kode', 40)->unique();
            $table->string('nama', 150);
            $table->string('jenis', 10); // persen | nominal
            $table->decimal('nilai', 15, 2);
            $table->date('mulai');
            $table->date('selesai');
            $table->decimal('min_belanja', 15, 0)->default(0);
            $table->string('cakupan', 20)->default('struk'); // struk | produk | kategori
            $table->string('target', 60)->nullable();
            $table->string('status', 10)->default('aktif');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('promo');
    }
};
