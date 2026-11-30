<?php

use App\Http\Controllers\RpcController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/api/csrf', fn () => response()->noContent());
Route::post('/api/rpc/{fn}', RpcController::class);

