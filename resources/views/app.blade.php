<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tokoku</title>
<link id="favicon" rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%230f766e'/%3E%3Ctext x='32' y='45' text-anchor='middle' font-family='Arial' font-size='42' font-weight='700' fill='white'%3ET%3C/text%3E%3C/svg%3E">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Red+Hat+Mono:wght@500&display=swap" rel="stylesheet">
@vite(['resources/scss/app.scss', 'resources/js/app.js'])
</head>
<body>

<div id="login" class="auth-page login hidden">
  <section class="auth-card login-shell">
    <div class="login-visual">
      <span class="login-orb login-orb-one" aria-hidden="true"></span>
      <span class="login-orb login-orb-two" aria-hidden="true"></span>
      <div class="login-visual-content">
        <div class="login-brand">
          <span class="brand-icon login-brand-mark" id="logoLogin">T</span>
          <span class="brand-name" id="namaLogin">Tokoku</span>
        </div>
        <div class="login-message">
          <span class="login-eyebrow">OPERASIONAL TOKO DALAM SATU TEMPAT</span>
          <h1>Semua kebutuhan toko, lebih mudah.</h1>
          <p>Pantau penjualan, kelola stok, dan jalankan operasional tokomu dengan lebih praktis.</p>
        </div>
        <div class="login-visual-footer">
          <span class="login-status-dot" aria-hidden="true"></span>
          <span>Platform operasional Tokoku</span>
        </div>
      </div>
    </div>

    <div class="login-form-side">
      <div class="login-form-content">
        <div class="login-heading">
          <span class="login-form-kicker">PORTAL TOKOKU</span>
          <h1 class="auth-title">Selamat datang</h1>
          <p class="auth-subtitle">Masuk untuk melanjutkan ke akun tokomu.</p>
        </div>

        <div class="form-group">
          <label class="form-label" for="u">Username</label>
          <input id="u" class="form-control" autocomplete="username" placeholder="Masukkan username">
        </div>

        <div class="form-group">
          <label class="form-label" for="p">Password</label>
          <div class="login-password-wrap input-affix">
            <input id="p" class="form-control" type="password"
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
        </div>

        <div id="err" class="err" aria-live="polite"></div>
        <button class="btn btn-primary login-submit" data-action-click='[["masuk",[]]]'>
          <span class="btn-spinner login-spinner" aria-hidden="true" hidden></span>
          <span class="login-submit-label">Masuk ke Tokoku</span>
        </button>

        <div class="auth-footer login-security">Akses aman untuk pengelolaan tokomu</div>
      </div>
    </div>
  </section>
</div>

<div id="app" class="app hidden">
  <aside id="sidebar" class="sidebar">
    <div class="side-head sidebar-brand">
      <span class="logo brand-icon" id="logoToko">T</span>
      <span class="brand-text brand-name" id="namaToko">Tokoku</span>
    </div>
    <nav class="sidebar-nav" id="menu"></nav>
    <div class="sidebar-footer">
      <div class="user-menu sidebar-user-menu" id="sidebarUserMenu">
        <button class="sidebar-user user-trigger" type="button" data-action-click='[["toggleUserMenu",["@element"]]]' aria-haspopup="true" aria-expanded="false" aria-controls="sidebarUserDropdown" title="Menu profil">
          <span class="avatar" aria-hidden="true">
            <span id="sidebarAvatar"></span>
            <span class="online"></span>
          </span>
          <span class="sidebar-user-info">
            <span class="name" id="sidebarUserName"></span>
            <span class="role" id="sidebarUserRole"></span>
          </span>
          <span class="more-btn" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="3" r="1.2"/><circle cx="8" cy="8" r="1.2"/><circle cx="8" cy="13" r="1.2"/></svg>
          </span>
        </button>
        <div class="user-dropdown sidebar-user-dropdown" id="sidebarUserDropdown" hidden>
          <button type="button" data-action-click='[["bukaProfil",[]],["tutupUserMenu",[]]]'>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></svg>
            <span>Foto profil</span>
          </button>
          <button type="button" data-action-click='[["bukaGantiPassword",[false]],["tutupUserMenu",[]]]'>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6"/><path d="M15.5 7.5l3 3L22 7l-3-3"/></svg>
            <span>Ganti password</span>
          </button>
          <div class="user-dropdown-divider"></div>
          <button class="user-logout" type="button" data-action-click='[["tutupUserMenu",[]],["keluar",[]]]'>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  </aside>
  <button class="mobile-nav-overlay sidebar-backdrop" type="button" aria-label="Tutup menu navigasi" data-action-click='[["tutupMenuMobile",[]]]' hidden></button>
  <main class="main">
    <header class="topbar">
      <div class="topbar-left">
        <button class="mobile-nav-toggle sidebar-toggle" type="button" aria-controls="sidebar" aria-label="Tutup menu navigasi" aria-expanded="true" data-action-click='[["toggleMenuMobile",[]]]'>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
        </button>
        <label class="search-box">
          <svg class="s-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="m11 11 3.5 3.5"/></svg>
          <input id="menuSearch" type="search" autocomplete="off" placeholder="Cari menu..." aria-label="Cari menu">
          <kbd>Ctrl K</kbd>
        </label>
      </div>
      <div class="topbar-right">
        <button class="tb-btn theme-toggle" type="button" data-action-click='[["toggleTema",[]]]' title="Aktifkan mode gelap" aria-label="Aktifkan mode gelap" aria-pressed="false">
          <svg class="theme-icon-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
          <svg class="theme-icon-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
        <div class="user-menu" id="userMenu">
          <button class="tb-avatar user-trigger" type="button" data-action-click='[["toggleUserMenu",["@element"]]]' aria-haspopup="true" aria-expanded="false" aria-controls="userDropdown" aria-label="Menu akun">
            <span class="av" id="avatar" aria-hidden="true"></span>
          </button>
          <div class="user-dropdown" id="userDropdown" hidden>
            <div class="user-dropdown-heading">
              <strong id="namaMe"></strong>
              <small id="roleMe"></small>
            </div>
            <button type="button" data-action-click='[["bukaProfil",[]],["tutupUserMenu",[]]]'>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></svg>
              <span>Foto profil</span>
            </button>
            <button type="button" data-action-click='[["bukaGantiPassword",[false]],["tutupUserMenu",[]]]'>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6"/><path d="M15.5 7.5l3 3L22 7l-3-3"/></svg>
              <span>Ganti password</span>
            </button>
            <div class="user-dropdown-divider"></div>
            <button class="user-logout" type="button" data-action-click='[["tutupUserMenu",[]],["keluar",[]]]'>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>
    </header>
    <div class="page-wrapper">
      <header class="page-header">
        <div class="page-header-row">
          <div class="page-heading">
            <h1 id="judul" class="page-title"></h1>
            <p id="sub" class="page-subtitle"></p>
          </div>
          <div id="aksi" class="page-actions"></div>
        </div>
      </header>
      <div class="page-content" id="view"></div>
    </div>
  </main>
</div>

<div id="modal" class="modal"><div class="box" id="modalBox"></div></div>
<div class="toast-host" aria-live="polite"><div id="toast" class="toast" role="status"></div></div>


</body>
</html>
