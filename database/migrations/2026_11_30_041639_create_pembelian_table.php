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
        // pembelian
        Schema::create('pembelian', function (Blueprint $table) {
            $table->string('no_faktur', 30)->primary();
            $table->date('tanggal');
            $table->string('id_supplier', 20)->nullable();
            $table->string('supplier', 150)->nullable(); // nama saat faktur dibuat
            $table->decimal('total', 15, 0)->default(0);
            $table->string('id_user', 20);
            $table->string('status', 10)->default('draft')->index(); // draft | final
            $table->timestamps();
            $table->foreign('id_supplier')->references('id_supplier')->on('supplier')->nullOnDelete();
            $table->foreign('id_user')->references('id_user')->on('users');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pembelian');
    }
};
