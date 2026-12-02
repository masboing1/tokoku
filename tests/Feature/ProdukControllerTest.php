<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProdukControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_delete_product_without_references(): void
    {
        $admin = $this->createAdmin();
        $this->createProduct();

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusProduk', ['args' => ['PROD1']])
            ->assertOk()
            ->assertJsonPath('result', true);

        $this->assertDatabaseMissing('produk', ['id_produk' => 'PROD1']);
    }

    public function test_product_with_batch_history_cannot_be_deleted(): void
    {
        $admin = $this->createAdmin();
        $this->createProduct();

        DB::table('batch')->insert([
            'id_batch' => 'BATCH1',
            'id_produk' => 'PROD1',
            'tanggal_masuk' => '2026-01-01',
            'tanggal_kedaluwarsa' => '2027-01-01',
            'qty_awal' => 1,
            'qty_sisa' => 1,
            'harga_beli' => 10,
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusProduk', ['args' => ['PROD1']])
            ->assertUnprocessable()
            ->assertJsonPath(
                'message',
                'Produk masih digunakan pada batch. Ubah status produk menjadi nonaktif untuk menyembunyikannya.'
            );

        $this->assertDatabaseHas('produk', ['id_produk' => 'PROD1']);
    }

    public function test_product_targeted_promo_prevents_deletion(): void
    {
        $admin = $this->createAdmin();
        $this->createProduct();

        DB::table('promo')->insert([
            'id_promo' => 'PROMO1',
            'kode' => 'PROMO-1',
            'nama' => 'Promo produk',
            'jenis' => 'persen',
            'nilai' => 10,
            'mulai' => '2026-01-01',
            'selesai' => '2027-01-01',
            'cakupan' => 'produk',
            'target' => 'PROD1',
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusProduk', ['args' => ['PROD1']])
            ->assertUnprocessable()
            ->assertJsonPath(
                'message',
                'Produk masih digunakan pada promo. Ubah status produk menjadi nonaktif untuk menyembunyikannya.'
            );
    }

    public function test_product_in_purchase_details_cannot_be_deleted(): void
    {
        $admin = $this->createAdmin();
        $this->createProduct();

        DB::table('pembelian')->insert([
            'no_faktur' => 'FAK-1',
            'tanggal' => '2026-01-01',
            'total' => 10,
            'id_user' => $admin->id_user,
            'status' => 'draft',
        ]);
        DB::table('pembelian_detail')->insert([
            'no_faktur' => 'FAK-1',
            'id_produk' => 'PROD1',
            'nama' => 'Produk Test',
            'qty' => 1,
            'harga_beli' => 10,
            'subtotal' => 10,
        ]);

        $this->actingAs($admin)
            ->postJson('/api/rpc/hapusProduk', ['args' => ['PROD1']])
            ->assertUnprocessable()
            ->assertJsonPath(
                'message',
                'Produk masih digunakan pada detail pembelian. Ubah status produk menjadi nonaktif untuk menyembunyikannya.'
            );

        $this->assertDatabaseHas('produk', ['id_produk' => 'PROD1']);
    }

    public function test_non_admin_cannot_delete_product(): void
    {
        $cashier = $this->createUser('cashier1', 'kasir');
        $this->createProduct();

        $this->actingAs($cashier)
            ->postJson('/api/rpc/hapusProduk', ['args' => ['PROD1']])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Akses ditolak untuk peran ini.');

        $this->assertDatabaseHas('produk', ['id_produk' => 'PROD1']);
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

    private function createProduct(): void
    {
        DB::table('produk')->insert([
            'id_produk' => 'PROD1',
            'barcode' => 'BARCODE1',
            'jenis_kode' => 'internal',
            'nama' => 'Produk Test',
            'satuan' => 'pcs',
            'status' => 'draft',
        ]);
    }
}
