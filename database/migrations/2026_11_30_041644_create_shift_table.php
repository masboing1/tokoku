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
        // shift
        Schema::create('shift', function (Blueprint $table) {
            $table->string('id_shift', 20)->primary();
            $table->string('id_user', 20)->index();
            $table->dateTime('waktu_buka');
            $table->dateTime('waktu_tutup')->nullable();
            $table->decimal('uang_awal', 15, 0)->default(0);
            $table->decimal('uang_fisik', 15, 0)->nullable();
            $table->decimal('uang_seharusnya', 15, 0)->nullable();
            $table->decimal('selisih', 15, 0)->nullable();
            $table->foreign('id_user')->references('id_user')->on('users');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('shift');
    }
};
