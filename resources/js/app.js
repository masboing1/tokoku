import { pasangKombo } from './core/autocomplete.js';
import { toggleUserMenu, tutupUserMenu, terapkanTampilan, sinkronkanTombolMenu, toggleMenuMobile, tutupMenuMobile, toggleTema, togglePasswordLogin } from './core/shell.js';
import { halKasir, bagianProdukKasir, gambarGridProduk, filterGridProduk, setKategoriGrid, klikGrid, tambahKeranjang, ubahQtyDelta, setQtyDariInput, hapusItem, kosongkanKeranjang, renderKeranjang, renderPeringatan, setMetode, setBayar, renderQuick, hitungKasir, cariPelangganUI, daftarPelangganKasir, simpanPelangganKasir, resetKasir, bayarUI, sinkronKeranjang, tampilkanStruk, bukaShiftUI, tutupShiftUI, toggleUangFisik, tutupShiftSimpan } from './pages/cashier.js';
import { halProduk, gantiTabProduk, isiProduk, filterProduk, gambarProduk, setFilterProduk, formProdukById, formProduk, simpanProdukUI, konfirmasiHapusProduk, hapusProdukUI, isiKategori, gambarKategori, formKategoriById, formKategori, simpanKategoriUI, konfirmasiHapusKategori, hapusKategoriUI } from './pages/products.js';
import { halPembelian, muatRiwayatBeli, cariBeli, pilihBeli, tambahDariProduk, formProdukBaru, tambahBarisBaruUI, modalBaru, gambarBaris, hitungBeli, hapusBaris, ambilFormFaktur, simpanDraftUI, simpanBeliUI, lanjutDraft } from './pages/purchases.js';
import { halMutasi, gantiTabMutasi, renderIsiMutasi, tabelMutasi, bukaOpname, kembaliOpname, renderEditorOpname, hitungSelisihOpname, kumpulFisik, simpanFisikOpnameUI, finalisasiOpnameUI, setujuiOpnameUI, formMulaiOpname, mulaiOpnameUI, formRusak, simpanRusakUI, muatBatchRusak } from './pages/inventory.js';
import { halRiwayat, muatRiwayatShift, muatRiwayat, bukaDetailTransaksi, formVoid, voidUI } from './pages/sales-history.js';
import { halLaporan, muatRingkasan, tabLaporan, laporanStok, laporanLaba, tampilkanLaba } from './pages/reports.js';
import { halPromo, formPromoById, formPromo, opsiTarget, simpanPromoUI, konfirmasiHapusPromo, hapusPromoUI } from './pages/promotions.js';
import { halSupplier, formSupplierById, formSupplier, simpanSupplierUI, konfirmasiHapusSupplier, hapusSupplierUI } from './pages/suppliers.js';
import { halPelanggan, cariPelangganList, formPelangganById, formPelanggan, simpanPelangganUI, konfirmasiHapusPelanggan, hapusPelangganUI } from './pages/customers.js';
import { halUsers, avatarUser, gambarUser, formUserById, formUser, simpanUserUI, resetPasswordUI, resetPasswordSimpan, konfirmasiStatusUser, ubahStatusUI, fotoUserUI, simpanFotoUserUI, konfirmasiHapusUser, hapusUserUI } from './pages/users.js';
import { halPengaturan, tandaiPengaturanBerubah, simpanTransaksi, simpanPoin, bukaGantiPassword, lihatSandi, simpanGantiPassword, logoHtml, terapkanIdentitas, terapkanAvatar, pilihBerkas, simpanIdentitas, bukaProfil, simpanFotoUI } from './pages/settings.js';
import { halKategori } from './pages/categories.js';
import { halDashboard } from './pages/dashboard.js';
import { halRingkasanPemilik } from './pages/owner-summary.js';
import { halRiwayatShift } from './pages/shift-history.js';


import { $, fmt, num, dec, esc, inisial, hariIni, tglTampil, wktTampil, kpi, fmtQty, rp } from './core/format.js';
import { createRpcClient } from './core/api.js';
import { registerActionDispatcher } from './core/action-dispatcher.js';
import { runtime } from './core/runtime.js';
import { createSession } from './core/session.js';
import { createNavigation, toggleMenuGroup } from './core/navigation.js';
import { toast, openModal, closeModal } from './core/ui.js';

/* ---------- util ---------- */
let SID = localStorage.getItem('tokoku_sid') || '';
let ME = JSON.parse(localStorage.getItem('tokoku_me') || 'null');
let PROFIL = null, LOGO_BARU = null, FOTO_BARU = null;
let TOKO = null;
let PRODUK = [], FILTER_PRODUK = 'semua';
let MULAI_PROMISE = null, LOGIN_SEDANG = false;

const ROLE = { admin: 'Admin', kasir: 'Kasir', supervisor: 'Supervisor', pemilik: 'Pemilik' };
const IKON = {
  dashboard: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  kasir: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>',
  produk: '<path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7 12 12l8.7-5"/><path d="M12 22V12"/>',
  pembelian: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  kategori: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  laporan: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
  pengaturan: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  pelanggan: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  supplier: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  mutasi: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  promo: '<path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  shift: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
};
const MENU = [
  { id: 'dashboard', label: 'Dashboard', ikon: 'dashboard', grup: '', roles: ['admin','kasir','supervisor','pemilik'] },

  { id: 'kasir', label: 'Kasir (POS)', ikon: 'kasir', grup: 'Transaksi', roles: ['admin','kasir','supervisor'] },
  { id: 'riwayatShift', label: 'Riwayat Shift', ikon: 'shift', grup: 'Transaksi', roles: ['admin','kasir','supervisor','pemilik'] },
  { id: 'riwayat', label: 'Riwayat Transaksi', ikon: 'laporan', grup: 'Transaksi', roles: ['admin','kasir','supervisor','pemilik'] },
  { id: 'pembelian', label: 'Pembelian', ikon: 'pembelian', grup: 'Transaksi', roles: ['admin','supervisor'] },
  { id: 'mutasi', label: 'Mutasi & Opname', ikon: 'mutasi', grup: 'Transaksi', roles: ['admin','supervisor','pemilik'] },

  { id: 'produk', label: 'Produk & Batch', ikon: 'produk', grup: 'Master Data', roles: ['admin','kasir','supervisor'] },
  { id: 'pelanggan', label: 'Pelanggan & Poin', ikon: 'pelanggan', grup: 'Master Data', roles: ['admin','kasir','supervisor'] },
  { id: 'supplier', label: 'Supplier', ikon: 'supplier', grup: 'Master Data', roles: ['admin'] },
  { id: 'promo', label: 'Promo & Diskon', ikon: 'promo', grup: 'Master Data', roles: ['admin'] },

  { id: 'laporan', label: 'Laporan', ikon: 'laporan', grup: '', roles: ['admin','supervisor','pemilik'] },

  { id: 'users', label: 'Kelola User', ikon: 'users', grup: 'Pengaturan', roles: ['admin'] },
  { id: 'pengaturan', label: 'Umum', ikon: 'pengaturan', grup: 'Pengaturan', roles: ['admin'] }
];
const VIEW = { dashboard: halDashboard, kasir: halKasir, riwayatShift: halRiwayatShift, riwayat: halRiwayat, produk: halProduk, kategori: halKategori, pembelian: halPembelian, mutasi: halMutasi, promo: halPromo, supplier: halSupplier, pelanggan: halPelanggan, laporan: halLaporan, users: halUsers, pengaturan: halPengaturan };
const JUDUL = { dashboard: 'Dashboard', kasir: 'Kasir (POS)', riwayatShift: 'Riwayat Shift', riwayat: 'Riwayat Transaksi', produk: 'Produk & Batch', kategori: 'Kategori', pembelian: 'Pembelian', mutasi: 'Mutasi & Opname', promo: 'Promo & Diskon', supplier: 'Supplier', pelanggan: 'Pelanggan & Poin', laporan: 'Laporan', users: 'Kelola User', pengaturan: 'Umum' };

const navigation = createNavigation({ $, views: VIEW, titles: JUDUL, icons: IKON, escapeHtml: esc, closeMobileMenu: tutupMenuMobile });
const go = navigation.go;
const renderMenu = navigation.renderMenu;

/* ---------- server call (Laravel) ---------- */
let sessionActions = { paksaKeluar: () => {} };
const { call, api } = createRpcClient({ onSessionExpired: (message) => { toast(message); sessionActions.paksaKeluar(); } });

/* ---------- login & shell ---------- */
const session = createSession({
  call,
  $,
  getState: () => ({ loginSedang: LOGIN_SEDANG }),
  setState: (state) => {
    if (Object.hasOwn(state, 'loginSedang')) LOGIN_SEDANG = state.loginSedang;
    if (Object.hasOwn(state, 'sid')) SID = state.sid;
    if (Object.hasOwn(state, 'me')) ME = state.me;
  },
  start: mulai,
  beforeLogout: transisiSidebarKeLogin
});
sessionActions = session;
const { masuk, paksaKeluar, keluar } = session;
function mulai(opsi = {}) {
  if (MULAI_PROMISE) return MULAI_PROMISE;

  MULAI_PROMISE = (async () => {
    try {
      TOKO = await api('getPengaturan');
      PROFIL = await api('getProfil');
    } catch (e) { paksaKeluar(); return false; }

    if (PROFIL.wajib_ganti) {
      bukaGantiPassword(true);
      return false;
    }

    const login = $('#login');
    const app = $('#app');
    const bisaTransisi = Boolean(
      opsi.transisiWelcome &&
      !login.classList.contains('hidden') &&
      window.matchMedia && window.matchMedia('(min-width:901px) and (prefers-reduced-motion: no-preference)').matches &&
      typeof Element.prototype.animate === 'function' &&
      login.querySelector('.login-visual') && $('#sidebar')
    );

    app.classList.remove('hidden');
    if (bisaTransisi) app.classList.add('auth-enter-pending');
    else login.classList.add('hidden');

    terapkanIdentitas(TOKO);
    $('#namaMe').textContent = PROFIL.nama;
    $('#roleMe').textContent = ROLE[PROFIL.role] || PROFIL.role;
    $('#sidebarUserName').textContent = PROFIL.nama;
    $('#sidebarUserRole').textContent = ROLE[PROFIL.role] || PROFIL.role;
    terapkanAvatar();
    const boleh = MENU.filter(m => m.roles.includes(PROFIL.role));
    renderMenu(boleh);

    // Hanya startup login menunggu render halaman pertamanya.
    await go(boleh[0].id, true);

    // API dapat memaksa keluar saat render awal; jangan hidupkan kembali shell.
    if (app.classList.contains('hidden')) {
      app.classList.remove('auth-enter-pending');
      return false;
    }

    if (bisaTransisi) {
      const berhasil = await transisiWelcomeKeSidebar();
      if (!berhasil) {
        login.classList.add('hidden');
        app.classList.remove('auth-enter-pending');
      }
    }

    return true;
  })().finally(() => { MULAI_PROMISE = null; });

  return MULAI_PROMISE;
}

async function transisiWelcomeKeSidebar() {
  const login = $('#login');
  const app = $('#app');
  const panel = login && login.querySelector('.login-visual');
  const sidebar = $('#sidebar');
  if (!panel || !sidebar || typeof Element.prototype.animate !== 'function') return false;

  let salinan = null, animasiPanel = null, animasiApp = null, animasiIsi = null;
  try {
    const awal = panel.getBoundingClientRect();
    const tujuan = sidebar.getBoundingClientRect();
    if (!awal.width || !awal.height || !tujuan.width || !tujuan.height) return false;

    salinan = panel.cloneNode(true);
    salinan.classList.add('auth-welcome-flight');
    salinan.setAttribute('aria-hidden', 'true');
    Object.assign(salinan.style, {
      left: `${awal.left}px`, top: `${awal.top}px`,
      width: `${awal.width}px`, height: `${awal.height}px`
    });
    document.body.appendChild(salinan);

    login.classList.add('hidden');
    animasiPanel = salinan.animate([
      { left: `${awal.left}px`, top: `${awal.top}px`, width: `${awal.width}px`, height: `${awal.height}px`, borderRadius: '0px' },
      { left: `${tujuan.left}px`, top: `${tujuan.top}px`, width: `${tujuan.width}px`, height: `${tujuan.height}px`, borderRadius: '0px' }
    ], { duration: 420, easing: 'cubic-bezier(.22,.8,.25,1)', fill: 'both' });
    animasiApp = app.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 420, easing: 'ease-out', fill: 'both'
    });
    const isi = salinan.querySelector('.login-visual-content');
    if (isi) animasiIsi = isi.animate([
      { opacity: 1, transform: 'translateX(0)' },
      { opacity: 0, transform: 'translateX(-8px)' }
    ], { duration: 230, delay: 120, easing: 'ease-in', fill: 'both' });

    await Promise.all([animasiPanel.finished, animasiApp.finished, ...(animasiIsi ? [animasiIsi.finished] : [])]);
    return true;
  } catch (e) {
    return false;
  } finally {
    if (salinan) salinan.remove();
    if (animasiPanel) animasiPanel.cancel();
    if (animasiIsi) animasiIsi.cancel();
    if (animasiApp) animasiApp.cancel();
    login.classList.add('hidden');
    app.classList.remove('auth-enter-pending');
  }
}

async function transisiSidebarKeLogin() {
  const login = $('#login');
  const app = $('#app');
  const panel = login && login.querySelector('.login-visual');
  const sidebar = $('#sidebar');
  const bisaTransisi = window.matchMedia
    && window.matchMedia('(min-width:901px) and (prefers-reduced-motion: no-preference)').matches
    && typeof Element.prototype.animate === 'function';

  if (!panel || !sidebar || app.classList.contains('hidden') || !bisaTransisi) {
    return false;
  }

  let salinan = null;
  let animasiPanel = null;
  let animasiApp = null;
  let animasiLogin = null;

  try {
    login.classList.remove('hidden');
    login.classList.add('auth-exit-pending');
    app.classList.add('auth-exit-pending');

    const awal = sidebar.getBoundingClientRect();
    const tujuan = panel.getBoundingClientRect();
    if (!awal.width || !awal.height || !tujuan.width || !tujuan.height) {
      return false;
    }

    salinan = panel.cloneNode(true);
    salinan.classList.add('auth-welcome-flight', 'auth-sidebar-return-flight');
    salinan.removeAttribute('id');
    salinan.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    salinan.setAttribute('aria-hidden', 'true');
    Object.assign(salinan.style, {
      left: `${awal.left}px`,
      top: `${awal.top}px`,
      width: `${awal.width}px`,
      height: `${awal.height}px`,
      zIndex: '120'
    });
    document.body.appendChild(salinan);

    animasiPanel = salinan.animate([
      {
        left: `${awal.left}px`,
        top: `${awal.top}px`,
        width: `${awal.width}px`,
        height: `${awal.height}px`,
        borderRadius: '0px'
      },
      {
        left: `${tujuan.left}px`,
        top: `${tujuan.top}px`,
        width: `${tujuan.width}px`,
        height: `${tujuan.height}px`,
        borderRadius: '20px 0px 0px 20px'
      }
    ], { duration: 420, easing: 'cubic-bezier(.22,.8,.25,1)', fill: 'both' });
    animasiApp = app.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 420,
      easing: 'ease-in',
      fill: 'both'
    });
    animasiLogin = login.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 420,
      easing: 'ease-out',
      fill: 'both'
    });

    await Promise.all([animasiPanel.finished, animasiApp.finished, animasiLogin.finished]);
    return true;
  } finally {
    if (salinan) salinan.remove();
    if (animasiPanel) animasiPanel.cancel();
    if (animasiApp) animasiApp.cancel();
    if (animasiLogin) animasiLogin.cancel();
    login.classList.remove('auth-exit-pending');
    app.classList.remove('auth-exit-pending');
  }
}

/* ---------- dashboard ---------- */



/* ---------- kasir ---------- */
const svg = (inner, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const IKON_SCAN = '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="8" x2="7" y2="16"/><line x1="11" y1="8" x2="11" y2="16"/><line x1="15" y1="8" x2="15" y2="16"/>';
const IKON_KAMERA = '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>';
const IKON_LONCENG = '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>';
const IKON_TONG = '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>';
const IKON_STRUK = '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/>';
const IKON_TAMBAH = '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>';
const IKON_CENTANG = '<circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/>';
const IKON_PERINGATAN = '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>';
const IKON_OPNAME = '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 14l2 2 4-4"/>';

let PROMO_EDIT = null, PROMO_OPSI = {}, PROMO_LIST = [];
const STEP_QTY = { kg: 0.5, liter: 0.5, gram: 100 };
const stepQty = s => STEP_QTY[s] || 1;

/* ---------- kombo: pencarian dengan panah, Enter, dan Esc ---------- */



// Gaya Form: scan dan pencarian seperti biasa
// Gaya Grid: hanya kartu produk, klik untuk menambah ke keranjang














// Perubahan keranjang memicu pemeriksaan ulang promo otomatis.





















// Mengosongkan seluruh state transaksi yang sedang berjalan



// Menyamakan keranjang dengan data server. Mengembalikan true jika ada yang berubah.












/* ---------- produk ---------- */
let PRODUK_TAB = 'produk';


















/* ---------- kategori ---------- */
let KATEGORI = [];



// Dipanggil setelah simpan atau hapus kategori: tetap di tab Kategori














/* ---------- pembelian ---------- */
const SATUAN = ['pcs','kg','gram','liter','pack'];
let BELI = [], HASIL_BELI = [], KATEGORI_BELI = [], SUPPLIER_BELI = [];











// Form produk baru: produk dibuat saat faktur difinalisasi, berstatus draft




// Modal baru = rata-rata tertimbang: (stok lama x modal lama + qty x harga) / (stok lama + qty)




// Hanya memperbarui angka, supaya kursor di input tidak hilang saat mengetik












/* ---------- mutasi & opname ---------- */
let MUT_TAB = 'mutasi', MUT_FILTER = '', OPN_AKTIF = null, OPN_DATA = null;
const OPSI_FILTER = [['', 'Semua Jenis'], ['masuk', 'Masuk (Pembelian)'], ['keluar_jual', 'Keluar Jual'],
  ['retur_masuk', 'Retur Masuk'], ['retur_keluar', 'Retur ke Supplier'], ['rusak_kedaluwarsa', 'Rusak / Kedaluwarsa'], ['penyesuaian', 'Penyesuaian Opname']];
const JENIS_PILL = { masuk: 'p-ok', keluar_jual: 'p-warn', retur_masuk: 'p-info', retur_keluar: 'p-warn', rusak_kedaluwarsa: 'p-bad', penyesuaian: 'p-warn' };
const pillOpname = s => s === 'final' ? '<span class="pill p-ok">Final</span>'
  : s === 'menunggu_pemilik' ? '<span class="pill p-info">Menunggu Pemilik</span>'
  : '<span class="pill p-warn">Draft</span>';


































/* ---------- riwayat shift ---------- */




/* ---------- riwayat transaksi ---------- */
let RIWAYAT = [];














/* ---------- promo & diskon ---------- */
const PILL_PROMO = { aktif: 'p-ok', terjadwal: 'p-info', berakhir: 'p-mute', nonaktif: 'p-warn' };
const LABEL_PROMO = { aktif: 'Aktif', terjadwal: 'Terjadwal', berakhir: 'Berakhir', nonaktif: 'Nonaktif' };











/* ---------- supplier ---------- */
let SUPPLIER = [];








/* ---------- pelanggan ---------- */
let PELANGGAN = [], _cariPel;










/* ---------- laporan ---------- */









/* ---------- kelola user (admin) ---------- */
let DAFTAR_USER = [], FOTO_USER_ID = null;
const ROLE_OPSI = ['admin', 'kasir', 'supervisor', 'pemilik'];

























/* ---------- pengaturan ---------- */







/* ---------- ganti password (modal) ---------- */
const IKON_MATA = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
const IKON_MATA_TUTUP = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';

// Dipakai dari sidebar (paksa = false), dan saat password masih sementara (paksa = true).


// Mengganti tipe input antara password dan teks, lalu mengganti ikon tombolnya






// Dipakai di sidebar dan halaman login




/* ---------- start ---------- */

function cariPelangganDebounced() {
  clearTimeout(_cariPel);
  _cariPel = setTimeout(cariPelangganList, 300);
}

function formProdukBaruDariPencarian() {
  formProdukBaru($('#cariBeli').value.trim());
}

function setBeliQty(element, index) {
  BELI[index].qty = element.value;
  hitungBeli();
}

function setBeliHarga(element, index) {
  rp(element);
  BELI[index].harga_beli = element.value;
  hitungBeli();
}

function setBeliTanggal(element, index) {
  BELI[index].tanggal_kedaluwarsa = element.value;
}

function setFilterMutasiDariInput(element) {
  MUT_FILTER = element.value;
  renderIsiMutasi();
}

const ACTIONS = {
  bayarUI,
  bukaDetailTransaksi,
  bukaGantiPassword,
  bukaOpname,
  bukaProfil,
  bukaShiftUI,
  cariPelangganUI,
  closeModal,
  daftarPelangganKasir,
  esc,
  finalisasiOpnameUI,
  formKategori,
  formKategoriById,
  formMulaiOpname,
  formPelanggan,
  formPelangganById,
  formProduk,
  formProdukBaru,
  formProdukById,
  formPromo,
  formPromoById,
  formRusak,
  formSupplier,
  formSupplierById,
  formUser,
  formUserById,
  formVoid,
  fotoUserUI,
  filterGridProduk,
  gantiTabMutasi,
  gantiTabProduk,
  go,
  hapusBaris,
  hapusItem,
  hapusKategoriUI,
  hapusPromoUI,
  hapusProdukUI,
  hapusSupplierUI,
  hapusPelangganUI,
  hapusUserUI,
  hitungBeli,
  hitungKasir,
  hitungSelisihOpname,
  keluar,
  kembaliOpname,
  klikGrid,
  konfirmasiHapusKategori,
  konfirmasiHapusPromo,
  konfirmasiHapusProduk,
  konfirmasiHapusSupplier,
  konfirmasiHapusPelanggan,
  konfirmasiHapusUser,
  konfirmasiStatusUser,
  kosongkanKeranjang,
  lanjutDraft,
  lihatSandi,
  masuk,
  muatBatchRusak,
  muatRingkasan,
  muatRiwayat,
  muatRiwayatShift,
  mulaiOpnameUI,
  opsiTarget,
  pilihBeli,
  pilihBerkas,
  renderIsiMutasi,
  resetPasswordSimpan,
  resetPasswordUI,
  rp,
  setBayar,
  setFilterProduk,
  setKategoriGrid,
  setMetode,
  setujuiOpnameUI,
  simpanBeliUI,
  simpanDraftUI,
  simpanFisikOpnameUI,
  simpanFotoUI,
  simpanFotoUserUI,
  simpanGantiPassword,
  simpanIdentitas,
  simpanTransaksi,
  simpanKategoriUI,
  simpanPelangganKasir,
  simpanPelangganUI,
  simpanPoin,
  simpanProdukUI,
  simpanPromoUI,
  simpanRusakUI,
  simpanSupplierUI,
  simpanUserUI,
  tabLaporan,
  tambahBarisBaruUI,
  tandaiPengaturanBerubah,
  tampilkanLaba,
  toast,
  toggleMenuGroup,
  toggleMenuMobile,
  togglePasswordLogin,
  toggleTema,
  toggleUangFisik,
  toggleUserMenu,
  tutupMenuMobile,
  tutupShiftSimpan,
  tutupShiftUI,
  tutupUserMenu,
  ubahQtyDelta,
  setQtyDariInput,
  ubahStatusUI,
  voidUI,
  cariPelangganDebounced,
  formProdukBaruDariPencarian,
  setBeliQty,
  setBeliHarga,
  setBeliTanggal,
  setFilterMutasiDariInput,
  print: () => window.print()
};
registerActionDispatcher(ACTIONS);

// Feature modules receive app state through explicit runtime imports.
Object.defineProperties(runtime, {
  '$': { get: () => $ },
  '_cariPel': { get: () => _cariPel, set: (value) => { _cariPel = value; } },
  'ambilFormFaktur': { get: () => ambilFormFaktur },
  'api': { get: () => api },
  'avatarUser': { get: () => avatarUser },
  'bagianProdukKasir': { get: () => bagianProdukKasir },
  'bayarUI': { get: () => bayarUI },
  'BELI': { get: () => BELI, set: (value) => { BELI = value; } },
  'bukaDetailTransaksi': { get: () => bukaDetailTransaksi },
  'bukaGantiPassword': { get: () => bukaGantiPassword },
  'bukaOpname': { get: () => bukaOpname },
  'bukaProfil': { get: () => bukaProfil },
  'bukaShiftUI': { get: () => bukaShiftUI },
  'cariBeli': { get: () => cariBeli },
  'cariPelangganList': { get: () => cariPelangganList },
  'cariPelangganUI': { get: () => cariPelangganUI },
  'closeModal': { get: () => closeModal },
  'DAFTAR_USER': { get: () => DAFTAR_USER, set: (value) => { DAFTAR_USER = value; } },
  'daftarPelangganKasir': { get: () => daftarPelangganKasir },
  'dec': { get: () => dec },
  'esc': { get: () => esc },
  'FILTER_PRODUK': { get: () => FILTER_PRODUK, set: (value) => { FILTER_PRODUK = value; } },
  'filterProduk': { get: () => filterProduk },
  'finalisasiOpnameUI': { get: () => finalisasiOpnameUI },
  'fmt': { get: () => fmt },
  'fmtQty': { get: () => fmtQty },
  'formKategori': { get: () => formKategori },
  'formKategoriById': { get: () => formKategoriById },
  'formMulaiOpname': { get: () => formMulaiOpname },
  'formPelanggan': { get: () => formPelanggan },
  'formPelangganById': { get: () => formPelangganById },
  'formProduk': { get: () => formProduk },
  'formProdukBaru': { get: () => formProdukBaru },
  'formProdukById': { get: () => formProdukById },
  'formPromo': { get: () => formPromo },
  'formPromoById': { get: () => formPromoById },
  'formRusak': { get: () => formRusak },
  'formSupplier': { get: () => formSupplier },
  'formSupplierById': { get: () => formSupplierById },
  'formUser': { get: () => formUser },
  'formUserById': { get: () => formUserById },
  'formVoid': { get: () => formVoid },
  'filterGridProduk': { get: () => filterGridProduk },
  'FOTO_BARU': { get: () => FOTO_BARU, set: (value) => { FOTO_BARU = value; } },
  'FOTO_USER_ID': { get: () => FOTO_USER_ID, set: (value) => { FOTO_USER_ID = value; } },
  'fotoUserUI': { get: () => fotoUserUI },
  'gambarBaris': { get: () => gambarBaris },
  'gambarGridProduk': { get: () => gambarGridProduk },
  'gambarKategori': { get: () => gambarKategori },
  'gambarProduk': { get: () => gambarProduk },
  'gambarUser': { get: () => gambarUser },
  'gantiTabMutasi': { get: () => gantiTabMutasi },
  'gantiTabProduk': { get: () => gantiTabProduk },
  'go': { get: () => go },
  'halDashboard': { get: () => halDashboard },
  'halKasir': { get: () => halKasir },
  'halKategori': { get: () => halKategori },
  'halLaporan': { get: () => halLaporan },
  'halMutasi': { get: () => halMutasi },
  'halPelanggan': { get: () => halPelanggan },
  'halPembelian': { get: () => halPembelian },
  'halPengaturan': { get: () => halPengaturan },
  'halProduk': { get: () => halProduk },
  'halPromo': { get: () => halPromo },
  'halRingkasanPemilik': { get: () => halRingkasanPemilik },
  'halRiwayat': { get: () => halRiwayat },
  'halRiwayatShift': { get: () => halRiwayatShift },
  'halSupplier': { get: () => halSupplier },
  'halUsers': { get: () => halUsers },
  'hapusBaris': { get: () => hapusBaris },
  'hapusItem': { get: () => hapusItem },
  'hapusKategoriUI': { get: () => hapusKategoriUI },
  'hapusPromoUI': { get: () => hapusPromoUI },
  'hapusProdukUI': { get: () => hapusProdukUI },
  'hapusSupplierUI': { get: () => hapusSupplierUI },
  'hapusPelangganUI': { get: () => hapusPelangganUI },
  'hapusUserUI': { get: () => hapusUserUI },
  'hariIni': { get: () => hariIni },
  'HASIL_BELI': { get: () => HASIL_BELI, set: (value) => { HASIL_BELI = value; } },
  'hitungBeli': { get: () => hitungBeli },
  'hitungKasir': { get: () => hitungKasir },
  'hitungSelisihOpname': { get: () => hitungSelisihOpname },
  'IKON': { get: () => IKON },
  'IKON_CENTANG': { get: () => IKON_CENTANG },
  'IKON_KAMERA': { get: () => IKON_KAMERA },
  'IKON_LONCENG': { get: () => IKON_LONCENG },
  'IKON_MATA': { get: () => IKON_MATA },
  'IKON_MATA_TUTUP': { get: () => IKON_MATA_TUTUP },
  'IKON_OPNAME': { get: () => IKON_OPNAME },
  'IKON_PERINGATAN': { get: () => IKON_PERINGATAN },
  'IKON_SCAN': { get: () => IKON_SCAN },
  'IKON_STRUK': { get: () => IKON_STRUK },
  'IKON_TAMBAH': { get: () => IKON_TAMBAH },
  'IKON_TONG': { get: () => IKON_TONG },
  'inisial': { get: () => inisial },
  'isiKategori': { get: () => isiKategori },
  'isiProduk': { get: () => isiProduk },
  'JENIS_PILL': { get: () => JENIS_PILL },
  'KATEGORI': { get: () => KATEGORI, set: (value) => { KATEGORI = value; } },
  'KATEGORI_BELI': { get: () => KATEGORI_BELI, set: (value) => { KATEGORI_BELI = value; } },
  'kembaliOpname': { get: () => kembaliOpname },
  'klikGrid': { get: () => klikGrid },
  'konfirmasiHapusKategori': { get: () => konfirmasiHapusKategori },
  'konfirmasiHapusPromo': { get: () => konfirmasiHapusPromo },
  'konfirmasiHapusProduk': { get: () => konfirmasiHapusProduk },
  'konfirmasiHapusSupplier': { get: () => konfirmasiHapusSupplier },
  'konfirmasiHapusPelanggan': { get: () => konfirmasiHapusPelanggan },
  'konfirmasiHapusUser': { get: () => konfirmasiHapusUser },
  'konfirmasiStatusUser': { get: () => konfirmasiStatusUser },
  'kosongkanKeranjang': { get: () => kosongkanKeranjang },
  'kpi': { get: () => kpi },
  'kumpulFisik': { get: () => kumpulFisik },
  'LABEL_PROMO': { get: () => LABEL_PROMO },
  'lanjutDraft': { get: () => lanjutDraft },
  'laporanLaba': { get: () => laporanLaba },
  'laporanStok': { get: () => laporanStok },
  'lihatSandi': { get: () => lihatSandi },
  'LOGIN_SEDANG': { get: () => LOGIN_SEDANG, set: (value) => { LOGIN_SEDANG = value; } },
  'LOGO_BARU': { get: () => LOGO_BARU, set: (value) => { LOGO_BARU = value; } },
  'logoHtml': { get: () => logoHtml },
  'masuk': { get: () => masuk },
  'ME': { get: () => ME, set: (value) => { ME = value; } },
  'modalBaru': { get: () => modalBaru },
  'muatBatchRusak': { get: () => muatBatchRusak },
  'muatRingkasan': { get: () => muatRingkasan },
  'muatRiwayat': { get: () => muatRiwayat },
  'muatRiwayatBeli': { get: () => muatRiwayatBeli },
  'muatRiwayatShift': { get: () => muatRiwayatShift },
  'mulai': { get: () => mulai },
  'MULAI_PROMISE': { get: () => MULAI_PROMISE, set: (value) => { MULAI_PROMISE = value; } },
  'mulaiOpnameUI': { get: () => mulaiOpnameUI },
  'MUT_FILTER': { get: () => MUT_FILTER, set: (value) => { MUT_FILTER = value; } },
  'MUT_TAB': { get: () => MUT_TAB, set: (value) => { MUT_TAB = value; } },
  'num': { get: () => num },
  'openModal': { get: () => openModal },
  'OPN_AKTIF': { get: () => OPN_AKTIF, set: (value) => { OPN_AKTIF = value; } },
  'OPN_DATA': { get: () => OPN_DATA, set: (value) => { OPN_DATA = value; } },
  'OPSI_FILTER': { get: () => OPSI_FILTER },
  'opsiTarget': { get: () => opsiTarget },
  'pasangKombo': { get: () => pasangKombo },
  'PELANGGAN': { get: () => PELANGGAN, set: (value) => { PELANGGAN = value; } },
  'pilihBeli': { get: () => pilihBeli },
  'pilihBerkas': { get: () => pilihBerkas },
  'PILL_PROMO': { get: () => PILL_PROMO },
  'pillOpname': { get: () => pillOpname },
  'PRODUK': { get: () => PRODUK, set: (value) => { PRODUK = value; } },
  'PRODUK_TAB': { get: () => PRODUK_TAB, set: (value) => { PRODUK_TAB = value; } },
  'PROFIL': { get: () => PROFIL, set: (value) => { PROFIL = value; } },
  'PROMO_EDIT': { get: () => PROMO_EDIT, set: (value) => { PROMO_EDIT = value; } },
  'PROMO_LIST': { get: () => PROMO_LIST, set: (value) => { PROMO_LIST = value; } },
  'PROMO_OPSI': { get: () => PROMO_OPSI, set: (value) => { PROMO_OPSI = value; } },
  'renderEditorOpname': { get: () => renderEditorOpname },
  'renderIsiMutasi': { get: () => renderIsiMutasi },
  'renderKeranjang': { get: () => renderKeranjang },
  'renderPeringatan': { get: () => renderPeringatan },
  'renderQuick': { get: () => renderQuick },
  'resetKasir': { get: () => resetKasir },
  'resetPasswordSimpan': { get: () => resetPasswordSimpan },
  'resetPasswordUI': { get: () => resetPasswordUI },
  'RIWAYAT': { get: () => RIWAYAT, set: (value) => { RIWAYAT = value; } },
  'ROLE': { get: () => ROLE },
  'ROLE_OPSI': { get: () => ROLE_OPSI },
  'rp': { get: () => rp },
  'SATUAN': { get: () => SATUAN },
  'sessionActions': { get: () => sessionActions, set: (value) => { sessionActions = value; } },
  'setBayar': { get: () => setBayar },
  'setFilterProduk': { get: () => setFilterProduk },
  'setMetode': { get: () => setMetode },
  'setKategoriGrid': { get: () => setKategoriGrid },
  'setujuiOpnameUI': { get: () => setujuiOpnameUI },
  'SID': { get: () => SID, set: (value) => { SID = value; } },
  'simpanBeliUI': { get: () => simpanBeliUI },
  'simpanDraftUI': { get: () => simpanDraftUI },
  'simpanFisikOpnameUI': { get: () => simpanFisikOpnameUI },
  'simpanFotoUI': { get: () => simpanFotoUI },
  'simpanFotoUserUI': { get: () => simpanFotoUserUI },
  'simpanGantiPassword': { get: () => simpanGantiPassword },
  'simpanIdentitas': { get: () => simpanIdentitas },
  'simpanTransaksi': { get: () => simpanTransaksi },
  'simpanKategoriUI': { get: () => simpanKategoriUI },
  'simpanPelangganKasir': { get: () => simpanPelangganKasir },
  'simpanPelangganUI': { get: () => simpanPelangganUI },
  'simpanPoin': { get: () => simpanPoin },
  'simpanProdukUI': { get: () => simpanProdukUI },
  'tandaiPengaturanBerubah': { get: () => tandaiPengaturanBerubah },
  'simpanPromoUI': { get: () => simpanPromoUI },
  'simpanRusakUI': { get: () => simpanRusakUI },
  'simpanSupplierUI': { get: () => simpanSupplierUI },
  'simpanUserUI': { get: () => simpanUserUI },
  'sinkronKeranjang': { get: () => sinkronKeranjang },
  'stepQty': { get: () => stepQty },
  'SUPPLIER': { get: () => SUPPLIER, set: (value) => { SUPPLIER = value; } },
  'SUPPLIER_BELI': { get: () => SUPPLIER_BELI, set: (value) => { SUPPLIER_BELI = value; } },
  'svg': { get: () => svg },
  'tabelMutasi': { get: () => tabelMutasi },
  'tabLaporan': { get: () => tabLaporan },
  'tambahBarisBaruUI': { get: () => tambahBarisBaruUI },
  'tambahDariProduk': { get: () => tambahDariProduk },
  'tambahKeranjang': { get: () => tambahKeranjang },
  'tampilkanLaba': { get: () => tampilkanLaba },
  'tampilkanStruk': { get: () => tampilkanStruk },
  'terapkanAvatar': { get: () => terapkanAvatar },
  'terapkanIdentitas': { get: () => terapkanIdentitas },
  'tglTampil': { get: () => tglTampil },
  'toast': { get: () => toast },
  'toggleUangFisik': { get: () => toggleUangFisik },
  'TOKO': { get: () => TOKO, set: (value) => { TOKO = value; } },
  'tutupShiftSimpan': { get: () => tutupShiftSimpan },
  'tutupShiftUI': { get: () => tutupShiftUI },
  'ubahQtyDelta': { get: () => ubahQtyDelta },
  'ubahStatusUI': { get: () => ubahStatusUI },
  'voidUI': { get: () => voidUI },
  'wktTampil': { get: () => wktTampil }
});


window.addEventListener('DOMContentLoaded', () => {
  terapkanTampilan();
  sinkronkanTombolMenu(!window.matchMedia('(max-width:900px)').matches);
  const menuSearch = $('#menuSearch');
  if (menuSearch) {
    menuSearch.addEventListener('input', () => navigation.filterMenu(menuSearch.value));
    menuSearch.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        const firstMatch = $('#menu .menu-item:not([hidden])');
        if (firstMatch) firstMatch.click();
      }
      if (event.key === 'Escape' && menuSearch.value) {
        menuSearch.value = '';
        navigation.filterMenu('');
        event.stopPropagation();
      }
    });
  }
  window.addEventListener('resize', () => {
    const modeMobile = window.matchMedia('(max-width:900px)').matches;
    if (modeMobile) {
      $('#app').classList.remove('sidebar-collapsed');
      $('#app').classList.remove('mobile-nav-open');
      $('#sidebar').classList.remove('open');
      document.body.classList.remove('sidebar-open');
      $('.mobile-nav-overlay').hidden = true;
      sinkronkanTombolMenu(false);
    } else {
      $('#app').classList.remove('mobile-nav-open');
      $('#sidebar').classList.remove('open');
      document.body.classList.remove('sidebar-open');
      $('.mobile-nav-overlay').hidden = true;
      sinkronkanTombolMenu(!$('#app').classList.contains('sidebar-collapsed'));
    }
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (menuSearch) menuSearch.focus();
      return;
    }
    if (e.key === 'Escape') {
      tutupMenuMobile();
      tutupUserMenu();
    }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.user-menu')) tutupUserMenu();
  });
  call('getIdentitasPublik').then(terapkanIdentitas).catch(() => {});
  $('#p').addEventListener('keydown', e => { if (e.key === 'Enter') masuk(); });
  $('#u').addEventListener('keydown', e => { if (e.key === 'Enter') $('#p').focus(); });
  if (ME) mulai();
  else $('#login').classList.remove('hidden');
});
