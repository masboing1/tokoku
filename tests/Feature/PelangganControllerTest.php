<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PelangganControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_delete_customer_without_transaction_history(): void
    {
        $admin = $this->createUser('admin1', 'admin');
        $this->createCustomer();

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusPelanggan', ['args' => ['CUS1']])
            ->assertOk()
            ->assertJsonPath('result', true);

        $this->assertDatabaseMissing('pelanggan', ['id_pelanggan' => 'CUS1']);
    }

    public function test_customer_with_transaction_history_cannot_be_deleted(): void
    {
        $admin = $this->createUser('admin1', 'admin');
        $this->createCustomer();

        DB::table('transaksi')->insert([
            'no_struk' => 'STR-1',
            'waktu' => now(),
            'id_user' => $admin->id_user,
            'id_pelanggan' => 'CUS1',
            'subtotal' => 100,
            'total' => 100,
            'bayar' => 100,
            'metode' => 'tunai',
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusPelanggan', ['args' => ['CUS1']])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Pelanggan memiliki 1 riwayat transaksi sehingga tidak dapat dihapus. Data riwayat tetap dipertahankan.');

        $this->assertDatabaseHas('pelanggan', ['id_pelanggan' => 'CUS1']);
    }

    public function test_non_admin_cannot_delete_customer(): void
    {
        $cashier = $this->createUser('cashier1', 'kasir');
        $this->createCustomer();

        $this->actingAs($cashier)
            ->postJson('/api/rpc/hapusPelanggan', ['args' => ['CUS1']])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Akses ditolak untuk peran ini.');

        $this->assertDatabaseHas('pelanggan', ['id_pelanggan' => 'CUS1']);
    }

    private function createUser(string $id, string $role): User
    {
        return User::create([
            'id_user' => $id,
            'username' => $id,
            'hash_password' => Hash::make('password'),
            'nama' => 'Test '.$id,
            'role' => $role,
            'status' => 'aktif',
            'wajib_ganti_password' => false,
        ]);
    }

    private function createCustomer(): void
    {
        DB::table('pelanggan')->insert([
            'id_pelanggan' => 'CUS1',
            'nama' => 'Pelanggan Test',
        ]);
    }
}
