import { $ } from './format.js';

export function toggleUserMenu() {
  const menu = $('#userMenu');
  const terbuka = menu.classList.toggle('open');
  $('#userDropdown').hidden = !terbuka;
  $('.user-trigger').setAttribute('aria-expanded', String(terbuka));
}

export function tutupUserMenu() {
  $('#userMenu').classList.remove('open');
  $('#userDropdown').hidden = true;
  $('.user-trigger').setAttribute('aria-expanded', 'false');
}

export function terapkanTampilan() {
  const gelap = localStorage.getItem('tokoku_tema') === 'gelap';
  document.documentElement.dataset.theme = gelap ? 'dark' : 'light';
  $('#lblTema').textContent = gelap ? 'Mode terang' : 'Mode gelap';
}

export function sinkronkanTombolMenu(buka) {
  const tombol = $('.mobile-nav-toggle');
  if (!tombol) return;
  const label = buka ? 'Tutup menu navigasi' : 'Buka menu navigasi';
  tombol.setAttribute('aria-expanded', String(buka));
  tombol.setAttribute('aria-label', label);
  tombol.title = label;
}

export function toggleMenuMobile() {
  const app = $('#app');
  if (window.matchMedia('(max-width:900px)').matches) {
    const buka = app.classList.toggle('mobile-nav-open');
    $('.mobile-nav-overlay').hidden = !buka;
    sinkronkanTombolMenu(buka);
    return;
  }

  const tersembunyi = app.classList.toggle('sidebar-hidden');
  sinkronkanTombolMenu(!tersembunyi);
}

export function tutupMenuMobile() {
  $('#app').classList.remove('mobile-nav-open');
  $('.mobile-nav-overlay').hidden = true;
  const sidebarTampil = window.matchMedia('(max-width:900px)').matches
    ? false
    : !$('#app').classList.contains('sidebar-hidden');
  sinkronkanTombolMenu(sidebarTampil);
}

export function toggleTema() {
  const gelapSekarang = document.documentElement.dataset.theme === 'dark';
  localStorage.setItem('tokoku_tema', gelapSekarang ? 'terang' : 'gelap');
  terapkanTampilan();
}

export function togglePasswordLogin() {
  const input = $('#p');
  const icon = $('#passwordEyeIcon');
  const button = document.querySelector('.login-password-toggle');

  const tampil = input.type === 'password';
  input.type = tampil ? 'text' : 'password';

  icon.innerHTML = tampil
    ? '<path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 002.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0112 5c6.4 0 10 7 10 7a15.8 15.8 0 01-3 3.8"/><path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1 0 2-.2 2.9-.5"/>'
    : '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';

  button.setAttribute('aria-label', tampil ? 'Sembunyikan password' : 'Tampilkan password');
  button.title = tampil ? 'Sembunyikan password' : 'Tampilkan password';
}
