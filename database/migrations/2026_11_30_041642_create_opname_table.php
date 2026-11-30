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
        // opname
        Schema::create('opname', function (Blueprint $table) {
            $table->string('id_opname', 20)->primary();
            $table->date('tanggal');
            $table->string('kategori', 40)->default('');
            $table->string('id_user', 20);
            $table->string('status', 30)->default('draft')->index(); // draft | menunggu_pemilik | final
            $table->decimal('total_selisih_qty', 14, 3)->default(0);
            $table->decimal('total_selisih_nilai', 15, 0)->default(0);
            $table->string('id_penyetuju', 20)->nullable();
            $table->timestamps();
            $table->foreign('id_user')->references('id_user')->on('users');
            $table->foreign('id_penyetuju')->references('id_user')->on('users')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('opname');
    }
};
