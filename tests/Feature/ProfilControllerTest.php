<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfilControllerTest extends TestCase
{
    use RefreshDatabase;

    private const PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l0cAAAAASUVORK5CYII=';

    public function test_profile_photo_upload_stores_a_relative_path_and_returns_a_device_accessible_url(): void
    {
        Storage::fake('public');
        $user = $this->createUser();

        $response = $this->actingAs($user)
            ->postJson('http://tokoku.test/api/rpc/uploadFotoProfil', [
                'args' => [self::PNG_BASE64, 'image/png'],
            ]);

        $response->assertOk();
        $path = $user->fresh()->foto_url;

        $this->assertStringStartsWith('foto/foto-admin1-', $path);
        $this->assertDatabaseHas('users', ['id_user' => 'admin1', 'foto_url' => $path]);
        Storage::disk('public')->assertExists($path);
        $this->assertSame('http://tokoku.test/storage/'.$path, $response->json('result'));

        $this->get($response->json('result'))->assertOk();
    }

    public function test_profile_returns_current_host_for_legacy_absolute_photo_url(): void
    {
        $user = $this->createUser();
        $user->forceFill([
            'foto_url' => 'http://localhost/tokoku/storage/foto/foto-admin1.png',
        ])->save();

        $this->actingAs($user)
            ->postJson('http://tokoku.test/api/rpc/getProfil', ['args' => []])
            ->assertOk()
            ->assertJsonPath('result.foto_url', 'http://tokoku.test/storage/foto/foto-admin1.png');
    }

    private function createUser(): User
    {
        return User::create([
            'id_user' => 'admin1',
            'username' => 'admin1',
            'hash_password' => Hash::make('password'),
            'nama' => 'Test Admin',
            'role' => 'admin',
            'status' => 'aktif',
            'wajib_ganti_password' => false,
        ]);
    }
}
