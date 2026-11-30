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
        // supplier
        Schema::create('supplier', function (Blueprint $table) {
            $table->string('id_supplier', 20)->primary();
            $table->string('nama', 150)->index();
            $table->string('kontak', 30)->nullable();
            $table->text('alamat')->nullable();
            $table->string('status', 10)->default('aktif');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('supplier');
    }
};
