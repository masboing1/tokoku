<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SupplierControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_delete_supplier_without_purchase_history(): void
    {
        $admin = $this->createUser('admin1', 'admin');
        $this->createSupplier();

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusSupplier', ['args' => ['SUP1']])
            ->assertOk()
            ->assertJsonPath('result', true);

        $this->assertDatabaseMissing('supplier', ['id_supplier' => 'SUP1']);
    }

    public function test_supplier_with_purchase_history_cannot_be_deleted(): void
    {
        $admin = $this->createUser('admin1', 'admin');
        $this->createSupplier();

        DB::table('pembelian')->insert([
            'no_faktur' => 'FAK-1',
            'tanggal' => '2026-01-01',
            'id_supplier' => 'SUP1',
            'supplier' => 'Supplier Test',
            'total' => 100,
            'id_user' => $admin->id_user,
            'status' => 'final',
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusSupplier', ['args' => ['SUP1']])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Supplier memiliki 1 riwayat pembelian sehingga tidak dapat dihapus. Nonaktifkan saja untuk menjaga riwayat.');

        $this->assertDatabaseHas('supplier', ['id_supplier' => 'SUP1']);
    }

    public function test_non_admin_cannot_delete_supplier(): void
    {
        $user = $this->createUser('cashier1', 'kasir');
        $this->createSupplier();

        $this->actingAs($user)
            ->postJson('/api/rpc/hapusSupplier', ['args' => ['SUP1']])
            ->assertUnprocessable();

        $this->assertDatabaseHas('supplier', ['id_supplier' => 'SUP1']);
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

    private function createSupplier(): void
    {
        DB::table('supplier')->insert([
            'id_supplier' => 'SUP1',
            'nama' => 'Supplier Test',
            'status' => 'aktif',
        ]);
    }
}
