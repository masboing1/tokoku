<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tokoku</title>
<link id="favicon" rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%230f766e'/%3E%3Ctext x='32' y='45' text-anchor='middle' font-family='Arial' font-size='42' font-weight='700' fill='white'%3ET%3C/text%3E%3C/svg%3E">
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Red+Hat+Text:wght@600;700&family=Red+Hat+Mono:wght@500&display=swap" rel="stylesheet">
@vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body>

<div id="login" class="login hidden">
  <div class="login-shell">
    <section class="login-visual">
      <div class="login-orb login-orb-one"></div>
      <div class="login-orb login-orb-two"></div>
      <div class="login-visual-content">
        <div class="login-brand">
          <span class="login-brand-mark">T</span>
          <span>Tokoku</span>
        </div>

        <div class="login-message">
          <span class="login-eyebrow">MANAJEMEN TOKO LEBIH MUDAH</span>
          <h1>Kelola tokomu,<br>lebih mudah setiap hari.</h1>
          <p>Satu tempat untuk mengelola produk, transaksi, stok, dan laporan tokomu.</p>
        </div>

        <div class="login-visual-footer">
          <span class="login-status-dot"></span>
          Sistem manajemen toko terpadu
        </div>
      </div>
    </section>

    <section class="login-form-side">
      <div class="login-form-content">
        <div class="brand login-store-brand">
          <span class="logo" id="logoLogin">T</span>
          <span id="namaLogin">Tokoku</span>
        </div>

        <div class="login-heading">
          <h2>Selamat datang!</h2>
          <p>Silakan masuk untuk melanjutkan ke akun tokomu.</p>
        </div>

        <label class="f">
          Username
          <input id="u" autocomplete="username" placeholder="Masukkan username">
        </label>

        <label class="f">
          Password
          <div class="login-password-wrap">
            <input id="p" type="password"
              autocomplete="current-password"
              placeholder="Masukkan password">
            <button type="button"
              class="login-password-toggle"
              data-action-click='[["togglePasswordLogin",[]]]'
              aria-label="Tampilkan password"
              title="Tampilkan password">
              <svg id="passwordEyeIcon" viewBox="0 0 24 24"
                fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linecap="round"
                stroke-linejoin="round">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
        </label>

        <div id="err" class="err"></div>
        <button class="btn pri login-submit" data-action-click='[["masuk",[]]]'>
          Masuk ke Tokoku <span aria-hidden="true">→</span>
        </button>

        <div class="login-security">
          <span>🔒</span> Akses aman untuk pengelolaan tokomu
        </div>
      </div>
    </section>
  </div>
</div>

<div id="app" class="app hidden">
  <aside id="sidebar">
    <div class="side-head">
      <div class="brand"><span class="logo" id="logoToko">T</span><span class="brand-text" id="namaToko">Tokoku</span></div>
    </div>
    <nav class="menu" id="menu"></nav>
  </aside>
  <button class="mobile-nav-overlay" type="button" aria-label="Tutup menu navigasi" data-action-click='[["tutupMenuMobile",[]]]' hidden></button>
  <main>
    <header class="top">
      <button class="mobile-nav-toggle" type="button" aria-controls="sidebar" aria-label="Tutup menu navigasi" aria-expanded="true" data-action-click='[["toggleMenuMobile",[]]]'>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
      </button>
      <div style="flex:1;min-width:0"><h1 id="judul"></h1><small id="sub"></small></div>
      <div id="aksi" style="display:flex;gap:8px;align-items:center"></div>
      <div class="user-menu" id="userMenu">
        <button class="user-trigger" type="button" data-action-click='[["toggleUserMenu",[]]]' aria-haspopup="true" aria-expanded="false" aria-controls="userDropdown" aria-label="Menu akun">
          <span class="av" id="avatar" aria-hidden="true"></span>
          <span class="user-trigger-text"><strong id="namaMe"></strong><small id="roleMe"></small></span>
          <svg class="user-trigger-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="user-dropdown" id="userDropdown" hidden>
          <button type="button" data-action-click='[["bukaProfil",[]],["tutupUserMenu",[]]]'>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></svg>
            <span>Foto profil</span>
          </button>
          <button type="button" data-action-click='[["bukaGantiPassword",[false]],["tutupUserMenu",[]]]'>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6"/><path d="M15.5 7.5l3 3L22 7l-3-3"/></svg>
            <span>Ganti password</span>
          </button>
          <button type="button" data-action-click='[["toggleTema",[]]]'>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
            <span id="lblTema">Mode gelap</span>
          </button>
          <div class="user-dropdown-divider"></div>
          <button class="user-logout" type="button" data-action-click='[["tutupUserMenu",[]],["keluar",[]]]'>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>
    <div class="content" id="view"></div>
  </main>
</div>

<div id="modal" class="modal"><div class="box" id="modalBox"></div></div>
<div id="toast" class="toast"></div>


</body>
</html>
