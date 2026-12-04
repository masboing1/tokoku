<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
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

    public function test_legacy_logo_url_uses_the_current_request_host(): void
    {
        $admin = $this->createUser('admin1', 'admin');
        DB::table('pengaturan')->insert([
            'kunci' => 'logo_url',
            'nilai' => 'http://localhost/tokoku/public/storage/logo/logo-toko.png',
        ]);

        $this->actingAs($admin)
            ->postJson('http://tokoku.test/api/rpc/getPengaturan', ['args' => []])
            ->assertOk()
            ->assertJsonPath('result.logo_url', 'http://tokoku.test/storage/logo/logo-toko.png');
    }

    public function test_logo_upload_stores_a_relative_path_and_returns_a_device_accessible_url(): void
    {
        Storage::fake('public');
        $admin = $this->createUser('admin1', 'admin');
        $image = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l0cAAAAASUVORK5CYII=';

        $response = $this->actingAs($admin)
            ->postJson('http://tokoku.test/api/rpc/uploadLogo', [
                'args' => [$image, 'image/png'],
            ]);

        $response->assertOk();
        $path = DB::table('pengaturan')->where('kunci', 'logo_url')->value('nilai');

        $this->assertStringStartsWith('logo/logo-', $path);
        $this->assertDatabaseHas('pengaturan', ['kunci' => 'logo_url', 'nilai' => $path]);
        Storage::disk('public')->assertExists($path);
        $this->assertSame('http://tokoku.test/storage/'.$path, $response->json('result.logo_url'));

        $this->get($response->json('result.logo_url'))->assertOk();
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
