<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PengaturanControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_settings_default_receipt_width_to_80_mm(): void
    {
        $admin = $this->createUser('admin1', 'admin');

        $this->actingAs($admin)
            ->postJson('/api/rpc/getPengaturan', ['args' => []])
            ->assertOk()
            ->assertJsonPath('result.ukuran_struk_mm', 80);
    }

    public function test_admin_can_save_58_mm_receipt_width(): void
    {
        $admin = $this->createUser('admin1', 'admin');

        $this->actingAs($admin)
            ->postJson('/api/rpc/simpanPengaturan', ['args' => [['ukuran_struk_mm' => 58]]])
            ->assertOk()
            ->assertJsonPath('result.ukuran_struk_mm', 58);

        $this->assertDatabaseHas('pengaturan', [
            'kunci' => 'ukuran_struk_mm',
            'nilai' => '58',
        ]);
    }

    public function test_admin_can_save_80_mm_receipt_width(): void
    {
        $admin = $this->createUser('admin1', 'admin');

        $this->actingAs($admin)
            ->postJson('/api/rpc/simpanPengaturan', ['args' => [['ukuran_struk_mm' => 80]]])
            ->assertOk()
            ->assertJsonPath('result.ukuran_struk_mm', 80);

        $this->assertDatabaseHas('pengaturan', [
            'kunci' => 'ukuran_struk_mm',
            'nilai' => '80',
        ]);
    }

    public function test_rejects_70_mm_receipt_width_with_422(): void
    {
        $admin = $this->createUser('admin1', 'admin');

        $this->actingAs($admin)
            ->postJson('/api/rpc/simpanPengaturan', ['args' => [['ukuran_struk_mm' => 70]]])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Ukuran struk harus 58 mm atau 80 mm.');

        $this->assertDatabaseMissing('pengaturan', ['kunci' => 'ukuran_struk_mm']);
    }

    public function test_non_admin_cannot_change_receipt_width(): void
    {
        $cashier = $this->createUser('cashier1', 'kasir');

        $this->actingAs($cashier)
            ->postJson('/api/rpc/simpanPengaturan', ['args' => [['ukuran_struk_mm' => 58]]])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Akses ditolak untuk peran ini.');

        $this->assertDatabaseMissing('pengaturan', ['kunci' => 'ukuran_struk_mm']);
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
}
