<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class KategoriControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_delete_unused_category(): void
    {
        $admin = $this->createAdmin();
        $this->createCategory();

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusKategori', ['args' => ['CAT1']])
            ->assertOk()
            ->assertJsonPath('result', true);

        $this->assertDatabaseMissing('kategori', ['id_kategori' => 'CAT1']);
    }

    public function test_category_used_by_a_promo_cannot_be_deleted(): void
    {
        $admin = $this->createAdmin();
        $this->createCategory();

        DB::table('promo')->insert([
            'id_promo' => 'PROMO1',
            'kode' => 'PROMO-1',
            'nama' => 'Promo kategori',
            'jenis' => 'persen',
            'nilai' => 10,
            'mulai' => '2026-01-01',
            'selesai' => '2027-01-01',
            'cakupan' => 'kategori',
            'target' => 'Kategori Test',
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusKategori', ['args' => ['CAT1']])
            ->assertUnprocessable()
            ->assertJsonPath(
                'message',
                'Kategori masih dipakai 1 promo. Nonaktifkan saja, atau pindahkan data terkait terlebih dahulu.'
            );

        $this->assertDatabaseHas('kategori', ['id_kategori' => 'CAT1']);
    }

    public function test_category_list_includes_promo_dependency_count(): void
    {
        $admin = $this->createAdmin();
        $this->createCategory();

        DB::table('promo')->insert([
            'id_promo' => 'PROMO1',
            'kode' => 'PROMO-1',
            'nama' => 'Promo kategori',
            'jenis' => 'persen',
            'nilai' => 10,
            'mulai' => '2026-01-01',
            'selesai' => '2027-01-01',
            'cakupan' => 'kategori',
            'target' => 'Kategori Test',
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/listKategori', ['args' => []])
            ->assertOk()
            ->assertJsonPath('result.0.jumlah_promo', 1);
    }

    public function test_renaming_category_keeps_category_promo_target_in_sync(): void
    {
        $admin = $this->createAdmin();
        $this->createCategory();
        DB::table('promo')->insert([
            'id_promo' => 'PROMO1',
            'kode' => 'PROMO-1',
            'nama' => 'Promo kategori',
            'jenis' => 'persen',
            'nilai' => 10,
            'mulai' => '2026-01-01',
            'selesai' => '2027-01-01',
            'cakupan' => 'kategori',
            'target' => 'Kategori Test',
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/simpanKategori', ['args' => [[
                'id_kategori' => 'CAT1',
                'nama' => 'Kategori Baru',
                'keterangan' => '',
                'status' => 'aktif',
            ]]])
            ->assertOk();

        $this->assertDatabaseHas('promo', [
            'id_promo' => 'PROMO1',
            'target' => 'Kategori Baru',
        ]);
    }

    public function test_non_admin_cannot_delete_category(): void
    {
        $cashier = $this->createUser('cashier1', 'kasir');
        $this->createCategory();

        $this->actingAs($cashier)
            ->postJson('/api/rpc/hapusKategori', ['args' => ['CAT1']])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Akses ditolak untuk peran ini.');

        $this->assertDatabaseHas('kategori', ['id_kategori' => 'CAT1']);
    }

    private function createAdmin(): User
    {
        return $this->createUser('admin1', 'admin');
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

    private function createCategory(): void
    {
        DB::table('kategori')->insert([
            'id_kategori' => 'CAT1',
            'nama' => 'Kategori Test',
            'status' => 'aktif',
        ]);
    }
}
