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
        // biaya
        Schema::create('biaya', function (Blueprint $table) {
            $table->id();
            $table->date('tanggal')->index();
            $table->string('kategori', 30)->index(); // operasional | kerugian_barang
            $table->text('keterangan')->nullable();
            $table->decimal('nominal', 15, 0);
            $table->string('id_user', 20);
            $table->timestamps();
            $table->foreign('id_user')->references('id_user')->on('users');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('biaya');
    }
};
