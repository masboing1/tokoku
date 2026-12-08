import { $ } from './format.js';

export function toggleUserMenu(trigger) {
  const menu = trigger.closest('.user-menu');
  if (!menu) {
    return;
  }

  const terbuka = !menu.classList.contains('open');
  tutupUserMenu();
  if (!terbuka) {
    return;
  }

  menu.classList.add('open');
  menu.querySelector('.user-dropdown').hidden = false;
  trigger.setAttribute('aria-expanded', 'true');
}

export function tutupUserMenu() {
  document.querySelectorAll('.user-menu').forEach((menu) => {
    menu.classList.remove('open');
    menu.querySelector('.user-dropdown').hidden = true;
    menu.querySelector('.user-trigger').setAttribute('aria-expanded', 'false');
  });
}

export function terapkanTampilan() {
  const gelap = localStorage.getItem('tokoku_tema') === 'gelap';
  document.documentElement.dataset.theme = gelap ? 'dark' : 'light';
  const tombolTema = $('.theme-toggle');
  if (tombolTema) {
    const label = gelap ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
    tombolTema.setAttribute('aria-label', label);
    tombolTema.setAttribute('title', label);
    tombolTema.setAttribute('aria-pressed', String(gelap));
  }
}

export function sinkronkanTombolMenu(buka) {
  const tombol = $('.mobile-nav-toggle');
  if (!tombol) return;
  const isMobile = window.matchMedia('(max-width:900px)').matches;
  const label = isMobile
    ? (buka ? 'Tutup menu navigasi' : 'Buka menu navigasi')
    : (buka ? 'Ciutkan navigasi' : 'Perluas navigasi');
  tombol.setAttribute('aria-expanded', String(buka));
  tombol.setAttribute('aria-label', label);
  tombol.title = label;
}

export function toggleMenuMobile() {
  const app = $('#app');
  if (window.matchMedia('(max-width:900px)').matches) {
    const buka = app.classList.toggle('mobile-nav-open');
    $('#sidebar').classList.toggle('open', buka);
    document.body.classList.toggle('sidebar-open', buka);
    $('.mobile-nav-overlay').hidden = !buka;
    sinkronkanTombolMenu(buka);
    return;
  }

  const ciut = app.classList.toggle('sidebar-collapsed');
  sinkronkanTombolMenu(!ciut);
}

export function tutupMenuMobile() {
  $('#app').classList.remove('mobile-nav-open');
  $('#sidebar').classList.remove('open');
  document.body.classList.remove('sidebar-open');
  $('.mobile-nav-overlay').hidden = true;
  const sidebarTampil = window.matchMedia('(max-width:900px)').matches
    ? false
    : !$('#app').classList.contains('sidebar-collapsed');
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
