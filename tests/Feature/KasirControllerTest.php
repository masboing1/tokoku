<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class KasirControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_transaction_response_contains_history_format_time_and_cashier_name(): void
    {
        $this->travelTo('2026-12-04 10:00:00');
        $cashier = $this->createCashier();
        DB::table('produk')->insert([
            'id_produk' => 'PROD1',
            'barcode' => '123456789',
            'jenis_kode' => 'internal',
            'nama' => 'Produk Tes',
            'satuan' => 'pcs',
            'ada_kedaluwarsa' => false,
            'harga_jual' => 1000,
            'harga_modal' => 500,
            'stok' => 1,
            'stok_minimum' => 0,
            'status' => 'aktif',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($cashier)->postJson('/api/rpc/simpanTransaksi', [
            'args' => [[
                'items' => [['id_produk' => 'PROD1', 'qty' => 1]],
                'metode' => 'Tunai',
                'bayar' => 1000,
            ]],
        ]);

        $response->assertOk()
            ->assertJsonPath('result.waktu', '2026-12-04 10:00')
            ->assertJsonPath('result.kasir', 'Kasir Tes');

        $this->assertDatabaseHas('transaksi', [
            'no_struk' => $response->json('result.no_struk'),
            'id_user' => $cashier->id_user,
            'waktu' => '2026-12-04 10:00:00',
        ]);
    }

    private function createCashier(): User
    {
        return User::create([
            'id_user' => 'cashier1',
            'username' => 'cashier1',
            'hash_password' => Hash::make('password'),
            'nama' => 'Kasir Tes',
            'role' => 'kasir',
            'status' => 'aktif',
            'wajib_ganti_password' => false,
        ]);
    }
}
