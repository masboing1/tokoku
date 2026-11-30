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
        // log (id_user berisi '-' untuk login gagal, jadi tidak pakai foreign key)
        Schema::create('log', function (Blueprint $table) {
            $table->id();
            $table->dateTime('waktu')->index();
            $table->string('id_user', 20)->nullable()->index();
            $table->string('aksi', 60)->index();
            $table->string('objek', 60)->nullable();
            $table->text('detail')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('log');
    }
};
