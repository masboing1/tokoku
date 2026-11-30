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
        // kategori
        Schema::create('kategori', function (Blueprint $table) {
            $table->string('id_kategori', 20)->primary();
            $table->string('nama', 40)->unique();
            $table->text('keterangan')->nullable();
            $table->string('status', 10)->default('aktif');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('kategori');
    }
};
