<?php

use App\Http\Controllers\RpcController;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

Route::get('/', function () {
    return response()->file(public_path('app.html'));
});

Route::get('/api/csrf', fn () => response()->noContent());
Route::post('/api/rpc/{fn}', RpcController::class);

Route::get('/storage/{folder}/{filename}', function (string $folder, string $filename) {
    abort_unless(in_array($folder, ['logo', 'foto'], true), 404);
    abort_unless(preg_match('/^[A-Za-z0-9._-]+$/', $filename) === 1, 404);

    $path = $folder.'/'.$filename;
    abort_unless(Storage::disk('public')->exists($path), 404);

    return Storage::disk('public')->response($path);
});
