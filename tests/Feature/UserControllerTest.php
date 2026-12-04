<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_list_uses_the_current_request_host_for_legacy_photo_urls(): void
    {
        $admin = $this->createUser('admin1', 'admin');
        $admin->forceFill([
            'foto_url' => 'http://localhost/tokoku/storage/foto/foto-admin.png',
        ])->save();

        $this->actingAs($admin)
            ->postJson('http://tokoku.test/api/rpc/listUsers', ['args' => []])
            ->assertOk()
            ->assertJsonPath('result.0.foto_url', 'http://tokoku.test/storage/foto/foto-admin.png');
    }

    public function test_admin_can_delete_user_without_activity_history(): void
    {
        $admin = $this->createUser('admin1', 'admin');
        $target = $this->createUser('cashier1', 'kasir');
        DB::table('sessions')->insert([
            'id' => 'session-cashier',
            'user_id' => $target->id_user,
            'payload' => '',
            'last_activity' => now()->timestamp,
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusUser', ['args' => [$target->id_user]])
            ->assertOk()
            ->assertJsonPath('result', true);

        $this->assertDatabaseMissing('users', ['id_user' => $target->id_user]);
        $this->assertDatabaseMissing('sessions', ['user_id' => $target->id_user]);
    }

    public function test_user_with_audit_history_cannot_be_deleted(): void
    {
        $admin = $this->createUser('admin1', 'admin');
        $target = $this->createUser('cashier1', 'kasir');
        DB::table('log')->insert([
            'waktu' => now(),
            'id_user' => $target->id_user,
            'aksi' => 'uji',
            'objek' => 'Users',
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusUser', ['args' => [$target->id_user]])
            ->assertUnprocessable()
            ->assertJsonPath(
                'message',
                'User sudah tercatat dalam aktivitas sehingga tidak dapat dihapus. Nonaktifkan akun untuk menghentikan akses tanpa menghapus riwayat.'
            );

        $this->assertDatabaseHas('users', ['id_user' => $target->id_user]);
    }

    public function test_admin_cannot_delete_own_account(): void
    {
        $admin = $this->createUser('admin1', 'admin');

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusUser', ['args' => [$admin->id_user]])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Anda tidak bisa menghapus akun sendiri.');

        $this->assertDatabaseHas('users', ['id_user' => $admin->id_user]);
    }

    public function test_non_admin_cannot_delete_user(): void
    {
        $cashier = $this->createUser('cashier1', 'kasir');
        $target = $this->createUser('cashier2', 'kasir');

        $this->actingAs($cashier)
            ->postJson('/api/rpc/hapusUser', ['args' => [$target->id_user]])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Akses ditolak untuk peran ini.');

        $this->assertDatabaseHas('users', ['id_user' => $target->id_user]);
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
