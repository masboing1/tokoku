
import { $, fmt, num, dec, esc, inisial, hariIni, tglTampil, wktTampil, kpi, fmtQty, rp } from './core/format.js';
import { createRpcClient } from './core/api.js';
import { createSession } from './core/session.js';
import { createNavigation, toggleMenuGroup } from './core/navigation.js';
import { toast, openModal, closeModal } from './core/ui.js';

/* ---------- util ---------- */
let SID = localStorage.getItem('tokoku_sid') || '';
let ME = JSON.parse(localStorage.getItem('tokoku_me') || 'null');
let PROFIL = null, LOGO_BARU = null, FOTO_BARU = null;
let TOKO = null, CART = [], HASIL = [], KASIR_PELANGGAN = null, KASIR_HITUNG = {}, SHIFT = null;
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
  start: mulai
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

/* ---------- dashboard ---------- */
async function halDashboard() {
  const d = await api('getDashboard');
  const metode = Object.entries(d.metode || {}).sort((a, b) => Number(b[1]) - Number(a[1]));
  const totalMetode = metode.reduce((sum, [, nilai]) => sum + Number(nilai || 0), 0);
  const jam = new Date().getHours();
  const sapaan = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 19 ? 'Selamat sore' : 'Selamat malam';
  const tanggal = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const rupiah = n => 'Rp' + fmt(n);
  const aksi = [];
  if (ME.role !== 'pemilik') aksi.push({id:'kasir',icon:IKON.kasir,title:'Buka kasir',desc:'Mulai transaksi penjualan'});
  if (['admin','kasir','supervisor'].includes(ME.role)) aksi.push({id:'produk',icon:IKON.produk,title:'Kelola produk',desc:'Lihat produk dan stok'});
  aksi.push({id:'riwayat',icon:IKON.laporan,title:'Riwayat transaksi',desc:'Periksa transaksi terbaru'});
  if (['admin','supervisor','pemilik'].includes(ME.role)) aksi.push({id:'laporan',icon:IKON.laporan,title:'Lihat laporan',desc:'Analisis performa toko'});
  const kartu = [
    {label:'Penjualan hari ini',value:rupiah(d.penjualan_hari_ini),note:'Total transaksi selesai hari ini',icon:IKON.laporan,tone:''},
    {label:'Jumlah transaksi',value:fmt(d.jumlah_transaksi),note:'Transaksi selesai hari ini',icon:IKON.kasir,tone:''},
    {label:'Stok menipis',value:fmt(d.stok_menipis),note:'Produk di bawah stok minimum',icon:IKON.produk,tone:'warn'},
    {label:'Batch kedaluwarsa',value:fmt(d.batch_kedaluwarsa),note:'Termasuk yang mendekati kedaluwarsa',icon:IKON_PERINGATAN,tone:'danger'}
  ];
  $('#sub').textContent = 'Ringkasan aktivitas dan kondisi operasional toko';
  $('#view').innerHTML = `
    <section class="dash-hero">
      <div>
        <div class="dash-eyebrow">Ringkasan operasional</div>
        <h2 class="dash-title">${esc(sapaan)}, ${esc(ME.nama || 'Pengguna')}!</h2>
        <div class="dash-date">${esc(tanggal)} <span aria-hidden="true">·</span> Berikut ringkasan toko hari ini.</div>
      </div>
      <div class="dash-hero-mark">${svg(IKON.dashboard,26)}</div>
    </section>
    <section class="dash-kpis" aria-label="Statistik utama">
      ${kartu.map(k => `
        <article class="card dash-kpi">
          <div class="dash-kpi-top">
            <span class="dash-kpi-label">${k.label}</span>
            <span class="dash-kpi-icon ${k.tone}">${svg(k.icon,19)}</span>
          </div>
          <div>
            <div class="dash-kpi-value">${k.value}</div>
            <div class="dash-kpi-note">${k.note}</div>
          </div>
        </article>`).join('')}
    </section>
    <section class="grid2">
      <article class="card dash-panel">
        <div class="row">
          <div>
            <div class="dash-section-title">Penjualan berdasarkan metode</div>
            <div class="small muted" style="margin-top:3px">Distribusi pembayaran hari ini</div>
          </div>
          <span class="chip chip-ok">Hari ini</span>
        </div>
        ${metode.length ? metode.map(([nama, nilai]) => {
          const persen = totalMetode > 0 ? Math.round(Number(nilai || 0) / totalMetode * 100) : 0;
          return `<div class="dash-method">
            <span class="dash-method-name">${esc(nama)}</span>
            <span class="dash-track" role="img" aria-label="${persen}%"><span class="dash-fill" style="display:block;width:${persen}%"></span></span>
            <span class="dash-method-value">${rupiah(nilai)}</span>
          </div>`;
        }).join('') : `
          <div class="dash-empty">
            ${svg(IKON.laporan,25)}
            <strong>Belum ada transaksi hari ini</strong>
            <span class="small">Ringkasan metode pembayaran akan muncul setelah transaksi selesai.</span>
          </div>`}
      </article>
      <article class="card dash-panel">
        <div class="dash-section-title">Akses cepat</div>
        <div class="small muted" style="margin-top:3px">Buka fitur yang sering digunakan</div>
        <div class="dash-actions">
          ${aksi.map(a => `
            <button class="dash-action" onclick="go('${a.id}')">
              <span class="dash-action-icon">${svg(a.icon,18)}</span>
              <span><strong>${a.title}</strong><small>${a.desc}</small></span>
            </button>`).join('')}
        </div>
      </article>
    </section>
    <section class="card dash-panel">
      <div class="row">
        <div>
          <div class="dash-section-title">Perlu perhatian</div>
          <div class="small muted" style="margin-top:3px">Pantau kondisi stok dan batch produk</div>
        </div>
        <span class="small muted">Status saat ini</span>
      </div>
      <div class="dash-alerts">
        <div class="dash-alert">
          <span class="dash-alert-label"><span class="dash-kpi-icon warn" style="width:30px;height:30px">${svg(IKON.produk,15)}</span>Produk dengan stok menipis</span>
          <span class="dash-alert-count">${fmt(d.stok_menipis)}</span>
        </div>
        <div class="dash-alert">
          <span class="dash-alert-label"><span class="dash-kpi-icon danger" style="width:30px;height:30px">${svg(IKON_PERINGATAN,15)}</span>Batch mendekati / melewati kedaluwarsa</span>
          <span class="dash-alert-count">${fmt(d.batch_kedaluwarsa)}</span>
        </div>
      </div>
    </section>`;
}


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

let METODE = 'Tunai';
let REQ_BAYAR = null, BAYAR_SEDANG = false;
let PROMO = null, PROMO_EDIT = null, PROMO_OPSI = {}, PROMO_LIST = [];
const STEP_QTY = { kg: 0.5, liter: 0.5, gram: 100 };
const stepQty = s => STEP_QTY[s] || 1;

/* ---------- kombo: pencarian dengan panah, Enter, dan Esc ---------- */
function pasangKombo(inp, box, o) {
  const st = { items: [], idx: -1, seq: 0, timer: null };

  const tutup = () => { st.items = []; st.idx = -1; box.innerHTML = ''; box.hidden = true; };

  const pilihItem = it => { tutup(); o.pilih(it); };

  const gambar = (kosong = '') => {
    if (!st.items.length) { box.innerHTML = kosong; box.hidden = !kosong; return; }
    box.hidden = false;
    box.innerHTML = st.items.map((it, i) =>
      `<div class="opsi${i === st.idx ? ' aktif' : ''}" data-i="${i}">${o.render(it)}</div>`).join('');
    const aktif = box.querySelector('.aktif');
    if (aktif) aktif.scrollIntoView({ block: 'nearest' });
  };

  // Hanya hasil pencarian terbaru yang ditampilkan
  const cari = q => {
    const giliran = ++st.seq;
    return o.cari(q).then(list => {
      if (giliran !== st.seq) return st.items;
      st.items = list; st.idx = -1;
      gambar(list.length ? '' : o.kosong(q));
      return list;
    }).catch(e => { toast(e.message); return []; });
  };

  inp.addEventListener('input', () => {
    if (o.onInput) o.onInput(inp.value);
    clearTimeout(st.timer);
    const q = inp.value.trim();
    if (!q) return tutup();
    st.timer = setTimeout(() => cari(q), 250);
  });

  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!st.items.length) return;
      e.preventDefault();
      const n = st.items.length;
      st.idx = e.key === 'ArrowDown' ? (st.idx + 1) % n : (st.idx <= 0 ? n - 1 : st.idx - 1);
      return gambar();
    }
    if (e.key === 'Escape') return tutup();
    if (e.key !== 'Enter') return;
    e.preventDefault();
    clearTimeout(st.timer);
    const q = inp.value.trim();
    if (!q) return;
    const dipilihPanah = st.idx >= 0 ? st.items[st.idx] : null;
    cari(q).then(list => {
      if (dipilihPanah) return pilihItem(dipilihPanah);
      if (o.exact) { const ex = o.exact(list, q); if (ex) return pilihItem(ex); }
      if (list.length === 1) return pilihItem(list[0]);
      if (o.enter) o.enter(q, list);
    });
  });

  inp.addEventListener('blur', () => setTimeout(tutup, 150));

  box.addEventListener('mousedown', e => {
    const el = e.target.closest('.opsi');
    if (!el) return;
    e.preventDefault(); // jaga fokus tetap di input
    const it = st.items[+el.dataset.i];
    if (it) pilihItem(it);
  });
}

let PRODUK_GRID = [];

async function halKasir() {
  const [sh, dash, daftar] = await Promise.all([
    api('getShift'),
    api('getDashboard'),
    TOKO.gaya_kasir === 'grid' ? api('listProdukKasir') : Promise.resolve([])
  ]);
  PRODUK_GRID = daftar;
  SHIFT = sh;
  resetKasir();

  const notif = (dash.stok_menipis || 0) + (dash.batch_kedaluwarsa || 0);
  $('#sub').textContent = 'Transaksi penjualan, scan barcode, poin pelanggan, dan shift kasir';
  $('#aksi').innerHTML = `<div class="notif">
    <button class="icon-btn" aria-label="Notifikasi ${notif} peringatan" title="Peringatan stok dan kedaluwarsa" onclick="go('dashboard')">${svg(IKON_LONCENG)}</button>
    ${notif ? `<span class="badge-num">${notif}</span>` : ''}
  </div>`;

  if (!SHIFT) {
    $('#view').innerHTML = `<section class="card" style="max-width:420px;display:flex;flex-direction:column;gap:12px">
      <b>Buka shift</b>
      <p class="muted" style="margin:0">Catat uang awal di laci sebelum mulai transaksi.</p>
      <label class="f">Uang awal (Rp)<input id="uangAwal" class="mono" inputmode="numeric" value="0" oninput="rp(this)"></label>
      <div><button class="btn pri" onclick="bukaShiftUI()">Buka shift</button></div>
    </section>`;
    return;
  }

  $('#view').innerHTML = `
    <section class="card shift-bar">
      <div class="row-wrap">
        <span class="chip chip-ok">Shift Aktif</span>
        <p style="margin:0">Kasir: <b>${esc(ME.nama)}</b> • Buka: <b>${esc(String(SHIFT.waktu_buka).slice(11, 16))}</b> • Uang Awal: <b>Rp${fmt(SHIFT.uang_awal)}</b> • Perkiraan Tunai: <b>Rp${fmt(SHIFT.uang_seharusnya)}</b></p>
      </div>
      <button class="btn" onclick="tutupShiftUI()">Tutup Shift</button>
    </section>

    <div class="kasir-grid">
      <div class="col">
        ${bagianProdukKasir()}

        <section class="card flush">
          <div class="card-h">
            <b>Keranjang Belanja (<span id="jumlahItem">0</span> item)</b>
            <button class="link danger" onclick="kosongkanKeranjang()">Kosongkan</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr>
                <th>Produk</th><th>Qty</th><th class="r">Subtotal</th><th></th>
              </tr></thead>
              <tbody id="keranjang"></tbody>
            </table>
          </div>
        </section>
      </div>

      <div class="col">
        <section class="card kasir-checkout">
          <div class="row checkout-head">
            <b>Pelanggan &amp; Pembayaran</b>
            <button class="link" onclick="daftarPelangganKasir()">+ Daftar Baru</button>
          </div>
          <div class="scan-row">
            <div class="kombo">
              <input id="hp" class="mono" inputmode="tel" autocomplete="off" placeholder="Cari nomor HP atau nama">
              <div id="dropHp" class="dropdown" hidden></div>
            </div>
            <button class="btn" onclick="cariPelangganUI()">Cari</button>
          </div>
          <div id="infoPelanggan"></div>
          <div class="scan-row checkout-promo">
            <input id="kodePromo" class="mono" placeholder="Kode promo (opsional)" style="text-transform:uppercase">
            <button class="btn" onclick="terapkanPromo()">Terapkan</button>
          </div>
          <div id="infoPromo"></div>
          <div class="checkout-summary">
            <div class="row"><span class="muted">Subtotal</span><b id="rSub">Rp0</b></div>
            <div class="row"><span class="muted">Diskon Promo</span><span class="ok-text" id="rPromo">Rp0</span></div>
            <div class="row"><span class="muted">Tukar Poin</span><span class="ok-text" id="rPoin">Rp0</span></div>
            <div class="row">
              <span class="muted">Diskon Kasir (maks ${TOKO.diskon_maks}%)</span>
              <span class="inline"><input id="diskon" class="pct mono" inputmode="numeric" value="0" oninput="hitungKasir()">%</span>
            </div>
            <div class="row total-row"><b>Total Bayar</b><span class="total" id="rTotal">Rp0</span></div>
          </div>

          <span class="muted small checkout-payment-label">Metode Pembayaran</span>
          <div class="seg" id="segMetode">
            ${['Tunai', 'QRIS', 'Transfer'].map(m => `<button type="button" data-m="${m}" onclick="setMetode('${m}')">${m}</button>`).join('')}
          </div>

          <label class="f">Uang Diterima<input id="bayar" class="bayar mono" inputmode="numeric" placeholder="0" oninput="rp(this);hitungKasir()"></label>
          <div class="quick" id="quickBayar"></div>

          <div class="kembali">
            <div>
              <div class="fw">Kembalian</div>
              <div class="small" id="rPoinDapat"></div>
            </div>
            <span class="kembali-nilai" id="rKembali">Rp0</span>
          </div>

          <button id="btnBayar" class="btn pri big-btn" onclick="bayarUI()">${svg(IKON_STRUK)} Simpan &amp; Cetak Struk</button>
        </section>
      </div>
    </div>`;

  if ($('#scan')) {
    pasangKombo($('#scan'), $('#hasilCari'), {
      cari: q => api('cariProduk', q),
      render: p => `<div class="row"><span>${esc(p.nama)}<div class="muted small"><span class="mono">${esc(p.barcode)}</span> · stok ${fmtQty(p.stok)} ${esc(p.satuan)}</div></span><b>Rp${fmt(p.harga_jual)}</b></div>`,
      kosong: q => `<div class="muted small" style="padding:10px 12px">Produk "${esc(q)}" tidak ditemukan. Coba sebagian nama atau kode TK-.</div>`,
      exact: (list, q) => list.find(p => String(p.barcode) === q),
      pilih: p => { tambahKeranjang(p); $('#scan').value = ''; $('#scan').focus(); }
    });
  }

  pasangKombo($('#hp'), $('#dropHp'), {
    cari: q => api('listPelanggan', q).then(l => l.slice(0, 8)),
    render: p => `<div><b>${esc(p.nama)}</b><div class="muted small mono">${esc(p.no_hp)} · ${fmt(p.poin)} poin</div></div>`,
    kosong: q => `<div class="muted small" style="padding:10px 12px">Tidak ada pelanggan cocok dengan "${esc(q)}". <button class="link" onclick="daftarPelangganKasir()">+ Daftar baru</button></div>`,
    onInput: () => {
      if (KASIR_PELANGGAN) { KASIR_PELANGGAN = null; $('#infoPelanggan').innerHTML = ''; hitungKasir(); }
    },
    pilih: p => { $('#hp').value = p.no_hp; cariPelangganUI(); },
    enter: () => cariPelangganUI()
  });

  if ($('#scan')) $('#scan').focus();
  renderKeranjang();
  if (TOKO.gaya_kasir === 'grid') gambarGridProduk();
  setMetode('Tunai');
}

// Gaya Form: scan dan pencarian seperti biasa
// Gaya Grid: hanya kartu produk, klik untuk menambah ke keranjang
function bagianProdukKasir() {
  if (TOKO.gaya_kasir === 'grid') {
    return `<section class="card">
      <div class="row"><b>Pilih produk</b><span class="muted small">Klik kartu untuk menambah ke keranjang</span></div>
      <div id="gridProduk" class="grid-produk gap-top"></div>
      <div id="peringatan" class="gap-top"></div>
    </section>`;
  }
  return `<section class="card">
    <label class="f" for="scan">Scan Barcode atau Cari Produk</label>
    <div class="scan-row" style="margin-top:6px">
      <div class="scan-input">${svg(IKON_SCAN, 20)}<input id="scan" autocomplete="off" placeholder="Scan barcode USB atau ketik nama / kode TK..."></div>
      <button class="btn" onclick="toast('Scan kamera belum tersedia. Gunakan scanner USB.')">${svg(IKON_KAMERA)} Kamera</button>
    </div>
    <div id="hasilCari" class="gap-top"></div>
    <div id="peringatan" class="gap-top"></div>
  </section>`;
}

function gambarGridProduk() {
  const box = $('#gridProduk');
  if (!box) return;
  if (!PRODUK_GRID.length) { box.innerHTML = '<p class="muted">Belum ada produk aktif.</p>'; return; }
  box.innerHTML = PRODUK_GRID.map((p, i) => {
    const habis = p.stok <= 0;
    const dekat = p.ada_kedaluwarsa && p.sisa_hari !== null && p.sisa_hari >= 0 && p.sisa_hari <= TOKO.peringatan_hari;
    const keterangan = habis
      ? '<span class="bad">Habis</span>'
      : 'Stok ' + fmtQty(p.stok) + (dekat ? ' · <span style="color:var(--warn)">Kedaluwarsa ' + (p.sisa_hari === 0 ? 'hari ini' : p.sisa_hari + ' hari') + '</span>' : '');
    return `<button type="button" class="kartu-produk" ${habis ? 'disabled' : ''} onclick="klikGrid(${i})">
      <span class="kp-nama">${esc(p.nama)}</span>
      <span class="muted small">${keterangan}</span>
      <span class="kp-harga">Rp${fmt(p.harga_jual)}<span class="muted small"> / ${esc(p.satuan)}</span></span>
    </button>`;
  }).join('');
}

function klikGrid(i) {
  tambahKeranjang(PRODUK_GRID[i]);
}

function tambahKeranjang(p) {
  if (p.ada_kedaluwarsa && p.sisa_hari !== null && p.sisa_hari < 0) {
    return toast(`${p.nama} sudah kedaluwarsa dan tidak bisa dijual.`);
  }
  if (p.stok <= 0) return toast(`Stok ${p.nama} habis.`);
  const c = CART.find(x => x.id_produk === p.id_produk);
  const baru = c ? Math.round((c.qty + stepQty(p.satuan)) * 1000) / 1000 : stepQty(p.satuan);
  if (baru > p.stok) return toast(`Stok ${p.nama} tidak cukup (sisa ${fmtQty(p.stok)} ${p.satuan}).`);
  if (c) c.qty = baru;
  else CART.push({
    id_produk: p.id_produk, nama: p.nama, barcode: p.barcode, satuan: p.satuan,
    harga_jual: p.harga_jual, stok: p.stok, sisa_hari: p.sisa_hari,
    ada_kedaluwarsa: p.ada_kedaluwarsa, qty: baru
  });
  renderKeranjang();
}

function ubahQtyDelta(i, d) {
  const c = CART[i];
  const baru = Math.round((c.qty + d * stepQty(c.satuan)) * 1000) / 1000;
  if (baru <= 0) { CART.splice(i, 1); return renderKeranjang(); }
  if (baru > c.stok) return toast(`Stok ${c.nama} tidak cukup.`);
  c.qty = baru;
  renderKeranjang();
}

function hapusItem(i) { CART.splice(i, 1); renderKeranjang(); }

function kosongkanKeranjang() { CART = []; renderKeranjang(); }

// Setiap perubahan keranjang melepas promo, supaya potongan selalu dihitung ulang
function renderKeranjang() {
  REQ_BAYAR = null;
  PROMO = null;
  if ($('#infoPromo')) $('#infoPromo').innerHTML = '';
  $('#jumlahItem').textContent = CART.length;
  $('#keranjang').innerHTML = CART.length ? CART.map((c, i) => `<tr>
      <td>
        <div class="fw">${esc(c.nama)}</div>
        <div class="muted small mono">${esc(c.barcode)} · Rp${fmt(c.harga_jual)} / ${esc(c.satuan)}</div>
      </td>
      <td>
        <div class="qty">
          <button type="button" onclick="ubahQtyDelta(${i},-1)" aria-label="Kurangi">−</button>
          <span>${fmtQty(c.qty)}</span>
          <button type="button" onclick="ubahQtyDelta(${i},1)" aria-label="Tambah">+</button>
        </div>
      </td>
      <td class="r fw">Rp${fmt(Math.round(c.qty * c.harga_jual))}</td>
      <td class="r"><button class="icon-btn danger" onclick="hapusItem(${i})" aria-label="Hapus ${esc(c.nama)}">${svg(IKON_TONG, 16)}</button></td>
    </tr>`).join('')
    : '<tr><td colspan="4" class="muted" style="text-align:center;padding:24px">Keranjang kosong. Scan produk untuk mulai.</td></tr>';
  renderPeringatan();
  hitungKasir();
}

function renderPeringatan() {
  const sudah = CART.filter(c => c.ada_kedaluwarsa && c.sisa_hari !== null && c.sisa_hari < 0);
  const dekat = CART.filter(c => c.ada_kedaluwarsa && c.sisa_hari !== null && c.sisa_hari >= 0 && c.sisa_hari <= TOKO.peringatan_hari);
  $('#peringatan').innerHTML =
    sudah.map(c => `<div class="alert bad-alert">${esc(c.nama)} sudah kedaluwarsa dan tidak bisa dijual. Hapus dari keranjang.</div>`).join('') +
    dekat.map(c => `<div class="alert warn-alert"><b>Peringatan FEFO:</b>&nbsp;${esc(c.nama)} kedaluwarsa ${c.sisa_hari === 0 ? 'hari ini' : c.sisa_hari + ' hari lagi'}. Penjualan tetap diizinkan.</div>`).join('');
}

async function terapkanPromo() {
  const kode = $('#kodePromo').value.trim();
  if (!kode) return toast('Masukkan kode promo.');
  if (!CART.length) return toast('Keranjang masih kosong.');
  try {
    const r = await api('cekPromo', kode, CART.map(c => ({ id_produk: c.id_produk, qty: c.qty })));
    PROMO = r;
    $('#infoPromo').innerHTML = `<div class="infobox">
      <div class="row"><div><div class="fw mono">${esc(r.kode)}</div><div class="muted small">${esc(r.nama)}</div></div>
      <button class="link danger" onclick="lepasPromo()">Lepas</button></div>
      <div class="ok-text fw">Potongan −Rp${fmt(r.diskon)}</div></div>`;
    hitungKasir();
  } catch (e) { toast(e.message); }
}

function lepasPromo() {
  PROMO = null;
  $('#infoPromo').innerHTML = '';
  $('#kodePromo').value = '';
  hitungKasir();
}

function setMetode(m) {
  METODE = m;
  document.querySelectorAll('#segMetode button').forEach(b => {
    const on = b.dataset.m === m;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
  hitungKasir();
}

function setBayar(v) {
  $('#bayar').value = fmt(v);
  hitungKasir();
}

function renderQuick(total) {
  const box = $('#quickBayar');
  if (METODE !== 'Tunai' || total <= 0) { box.innerHTML = ''; return; }
  const opsi = [...new Set([total, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000])]
    .filter(v => v >= total).slice(0, 3);
  box.innerHTML = opsi.map((v, i) =>
    `<button type="button" onclick="setBayar(${v})">${i === 0 ? 'Uang Pas' : 'Rp' + fmt(v)}</button>`).join('');
}

function hitungKasir() {
  const sub = CART.reduce((a, c) => a + Math.round(c.qty * c.harga_jual), 0);
  const persen = dec($('#diskon').value) || 0;
  const dsk = Math.round(sub * persen / 100);
  const promo = PROMO ? PROMO.diskon : 0;
  const tk = $('#tukar');
  let tukarPoin = 0, potongan = 0;
  if (tk && tk.checked && KASIR_PELANGGAN && KASIR_PELANGGAN.bisa_tukar) {
    tukarPoin = Math.floor(KASIR_PELANGGAN.poin / TOKO.poin_minimal) * TOKO.poin_minimal;
    potongan = tukarPoin * TOKO.nilai_poin;
  }
  const total = Math.max(0, sub - dsk - promo - potongan);

  const bayarEl = $('#bayar');
  if (METODE !== 'Tunai') { bayarEl.value = fmt(total); bayarEl.disabled = true; }
  else bayarEl.disabled = false;

  const bayar = num(bayarEl.value);
  const dapat = $('#hp') && $('#hp').value.trim() ? Math.floor(total / (TOKO.poin_per_rupiah || 10000)) : 0;
  KASIR_HITUNG = { tukarPoin, total };

  $('#rSub').textContent = 'Rp' + fmt(sub);
  $('#rPromo').textContent = promo ? '−Rp' + fmt(promo) : 'Rp0';
  $('#rPoin').textContent = potongan ? '−Rp' + fmt(potongan) : 'Rp0';
  $('#rTotal').textContent = 'Rp' + fmt(total);
  if (METODE === 'Tunai' && bayarEl.value && bayar < total) {
    $('#rKembali').textContent = 'Kurang Rp' + fmt(total - bayar);
  } else {
    $('#rKembali').textContent = 'Rp' + fmt(METODE === 'Tunai' ? Math.max(0, bayar - total) : 0);
  }
  $('#rPoinDapat').textContent = dapat ? `Dapat ${fmt(dapat)} poin` : '';
  renderQuick(total);
}

async function cariPelangganUI() {
  const hp = $('#hp').value.trim();
  KASIR_PELANGGAN = null;
  const info = $('#infoPelanggan');
  if (!hp) { info.innerHTML = ''; return hitungKasir(); }
  if (!/\d/.test(hp)) {
    info.innerHTML = '<div class="infobox muted">Pilih pelanggan dari daftar, atau ketik nomor HP.</div>';
    return hitungKasir();
  }
  try {
    const p = await api('cariPelanggan', hp);
    if (!p) {
      info.innerHTML = '<div class="infobox muted">Nomor belum terdaftar. Pelanggan baru dibuat saat transaksi disimpan.</div>';
    } else {
      KASIR_PELANGGAN = p;
      info.innerHTML = `<div class="infobox">
        <div>
          <div class="fw">${esc(p.nama)}</div>
          <div class="muted small">Saldo: ${fmt(p.poin)} poin (Rp${fmt(p.poin * TOKO.nilai_poin)})</div>
        </div>
        ${p.bisa_tukar
          ? `<label class="check"><input type="checkbox" id="tukar" onchange="hitungKasir()"><span class="ok-text fw">Tukar poin</span></label>`
          : `<div class="muted small">Belum cukup untuk ditukar (minimal ${fmt(TOKO.poin_minimal)} poin).</div>`}
      </div>`;
    }
    hitungKasir();
  } catch (e) { toast(e.message); }
}

function daftarPelangganKasir() {
  openModal(`<h3 style="margin:0 0 14px">Pelanggan baru</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama<input id="kpNama"></label>
      <label class="f">Nomor HP<input id="kpHp" class="mono" inputmode="tel" value="${esc($('#hp') ? $('#hp').value : '')}"></label>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanPelangganKasir()">Simpan</button>
    </div>`);
}

async function simpanPelangganKasir() {
  try {
    await api('simpanPelanggan', { id_pelanggan: '', nama: $('#kpNama').value, no_hp: $('#kpHp').value });
    const hp = $('#kpHp').value;
    closeModal();
    $('#hp').value = hp;
    await cariPelangganUI();
    toast('Pelanggan terdaftar.');
  } catch (e) { toast(e.message); }
}
// Mengosongkan seluruh state transaksi yang sedang berjalan
function resetKasir() {
  CART = [];
  PROMO = null;
  KASIR_PELANGGAN = null;
  KASIR_HITUNG = {};
  REQ_BAYAR = null;
  METODE = 'Tunai';
}
async function bayarUI() {
  if (BAYAR_SEDANG) return;
  if (!CART.length) return toast('Keranjang masih kosong.');

  const tombol = $('#btnBayar');
  const htmlAwal = tombol.innerHTML;
  BAYAR_SEDANG = true;
  tombol.disabled = true;
  tombol.textContent = 'Memproses…';

  try {
    // Cek harga dan stok terbaru sebelum pembayaran
    const terbaru = await api('segarkanKeranjang', CART.map(c => c.id_produk));
    if (sinkronKeranjang(terbaru)) {
      renderKeranjang();
      return toast('Harga atau stok berubah. Periksa keranjang lalu bayar lagi.');
    }

    // Percobaan ulang memakai id yang sama, sehingga tidak membuat transaksi ganda
    REQ_BAYAR = REQ_BAYAR || (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
    const tk = $('#tukar');
    const tukar = tk && tk.checked && KASIR_PELANGGAN && KASIR_PELANGGAN.bisa_tukar ? KASIR_HITUNG.tukarPoin : 0;
    const metodeDipakai = METODE;

    // Salinan rincian untuk struk, diambil sebelum keranjang dikosongkan
    const subtotal = CART.reduce((a, c) => a + Math.round(c.qty * c.harga_jual), 0);
    const rincian = {
      items: CART.map(c => ({
        nama: c.nama, satuan: c.satuan, qty: c.qty,
        harga: c.harga_jual, subtotal: Math.round(c.qty * c.harga_jual)
      })),
      subtotal: subtotal,
      diskonKasir: Math.round(subtotal * dec($('#diskon').value) / 100),
      diskonPromo: PROMO ? PROMO.diskon : 0,
      kodePromo: PROMO ? PROMO.kode : '',
      poinDipakai: tukar,
      potonganPoin: tukar * TOKO.nilai_poin,
      pelanggan: KASIR_PELANGGAN ? KASIR_PELANGGAN.nama : ''
    };

    const r = await api('simpanTransaksi', {
      req_id: REQ_BAYAR,
      items: CART.map(c => ({ id_produk: c.id_produk, qty: c.qty })),
      hp: $('#hp').value.trim(),
      metode: metodeDipakai,
      bayar: num($('#bayar').value),
      diskon_persen: dec($('#diskon').value),
      tukar_poin: tukar,
      kode_promo: PROMO ? PROMO.kode : ''
    });
    REQ_BAYAR = null;
    resetKasir();
    tampilkanStruk(r, metodeDipakai, rincian);

    // Transaksi sudah tersimpan, jadi kegagalan memuat ulang layar tidak boleh terlihat seperti kegagalan transaksi
    try {
      await halKasir();
    } catch (e2) {
      toast('Transaksi tersimpan. Muat ulang halaman jika layar belum berubah.');
    }
  } catch (e) {
    toast(e.message);
  } finally {
    BAYAR_SEDANG = false;
    tombol.disabled = false;
    tombol.innerHTML = htmlAwal;
  }
}

// Menyamakan keranjang dengan data server. Mengembalikan true jika ada yang berubah.
function sinkronKeranjang(terbaru) {
  let berubah = false;
  CART = CART.filter(c => {
    const p = terbaru.find(x => x.id_produk === c.id_produk);
    const kedaluwarsa = p && p.ada_kedaluwarsa && p.sisa_hari !== null && p.sisa_hari < 0;
    if (!p || !p.ada || p.status !== 'aktif' || p.stok <= 0 || kedaluwarsa) {
      berubah = true;
      return false;
    }
    if (p.harga_jual !== c.harga_jual) berubah = true;
    if (p.stok < c.qty) { berubah = true; c.qty = p.stok; }
    Object.assign(c, {
      harga_jual: p.harga_jual, stok: p.stok, sisa_hari: p.sisa_hari,
      ada_kedaluwarsa: p.ada_kedaluwarsa, satuan: p.satuan
    });
    return true;
  });
  return berubah;
}

function tampilkanStruk(r, metode, rincian) {
  const potong = n => (n ? '−Rp' + fmt(n) : '');
  openModal(`<div class="struk">
    <div class="center"><b>${esc(TOKO.nama_toko)}</b>
      <div class="muted small">${esc(r.no_struk)}</div>
      ${rincian.pelanggan ? `<div class="muted small">Pelanggan: ${esc(rincian.pelanggan)}</div>` : ''}
    </div>
    <div style="margin-top:8px">
      ${rincian.items.map(i => `<div style="padding:4px 0">
        <div>${esc(i.nama)}</div>
        <div class="row"><span class="muted small">${fmtQty(i.qty)} ${esc(i.satuan)} × ${fmt(i.harga)}</span><span>${fmt(i.subtotal)}</span></div>
      </div>`).join('')}
    </div>
    <div class="row"><span>Subtotal</span><span>Rp${fmt(rincian.subtotal)}</span></div>
    ${rincian.diskonKasir ? `<div class="row"><span>Diskon</span><span>${potong(rincian.diskonKasir)}</span></div>` : ''}
    ${rincian.diskonPromo ? `<div class="row"><span>Promo ${esc(rincian.kodePromo)}</span><span>${potong(rincian.diskonPromo)}</span></div>` : ''}
    ${rincian.potonganPoin ? `<div class="row"><span>Tukar poin (${fmt(rincian.poinDipakai)})</span><span>${potong(rincian.potonganPoin)}</span></div>` : ''}
    <div class="row"><b>Total</b><b>Rp${fmt(r.total)}</b></div>
    <div class="row"><span>Metode</span><span>${esc(metode)}</span></div>
    <div class="row"><span>Bayar</span><span>Rp${fmt(r.total + r.kembali)}</span></div>
    <div class="row"><span>Kembali</span><span>Rp${fmt(r.kembali)}</span></div>
    ${r.poin_didapat ? `<div class="row"><span>Poin didapat</span><span>+${fmt(r.poin_didapat)}</span></div>
      <div class="row"><span>Saldo poin</span><span>${fmt(r.poin_saldo)}</span></div>` : ''}
    <div class="row-end" style="margin-top:12px">
      <button class="btn" onclick="closeModal()">Tutup</button>
      <button class="btn pri" onclick="window.print()">${svg(IKON_STRUK, 16)} Cetak</button>
    </div>
  </div>`);
}

async function bukaShiftUI() {
  try {
    await api('bukaShift', num($('#uangAwal').value));
    toast('Shift dibuka.');
    halKasir();
  } catch (e) { toast(e.message); }
}

function tutupShiftUI() {
  openModal(`<h3 style="margin:0 0 12px">Tutup shift</h3>
    <div class="card" style="padding:12px;margin-bottom:12px">
      <div class="muted small">Saldo perkiraan menurut sistem</div>
      <div class="fw mono">Rp${fmt(SHIFT.uang_seharusnya)}</div>
      <div class="muted small">Modal awal + transaksi tunai yang selesai.</div>
    </div>
    <label class="check"><input id="hitungFisik" type="checkbox" onchange="toggleUangFisik()"> Saya menghitung uang fisik di laci sekarang</label>
    <label class="f hidden" id="labelUangFisik">Hasil hitung uang fisik (Rp)<input id="uangFisik" class="mono" inputmode="numeric" oninput="rp(this)"></label>
    <div class="row-end" style="margin-top:14px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="tutupShiftSimpan()">Tutup shift</button>
    </div>`);
}

function toggleUangFisik() {
  const dihitung = $('#hitungFisik').checked;
  $('#labelUangFisik').classList.toggle('hidden', !dihitung);
  if (dihitung) $('#uangFisik').focus();
}

async function tutupShiftSimpan() {
  try {
    const hitungFisik = $('#hitungFisik').checked;
    if (hitungFisik && !$('#uangFisik').value.trim()) {
      return toast('Masukkan hasil hitung uang fisik, atau kosongkan pilihan hitung fisik.');
    }
    const uangFisik = hitungFisik ? num($('#uangFisik').value) : 0;
    const r = await api('tutupShift', uangFisik, hitungFisik);
    closeModal();
    toast(r.sudah_dihitung
      ? `Shift ditutup. Selisih Rp${fmt(r.selisih)}`
      : 'Shift ditutup. Saldo fisik belum diverifikasi.');
    halKasir();
  } catch (e) { toast(e.message); }
}

/* ---------- produk ---------- */
let PRODUK_TAB = 'produk';

async function halProduk() {
  const bisaKategori = ['admin', 'supervisor'].includes(ME.role);
  if (PRODUK_TAB === 'kategori' && !bisaKategori) PRODUK_TAB = 'produk';
  $('#view').innerHTML = `
    <section class="card row-wrap" style="justify-content:space-between">
      <div class="tabs">
        <button class="btn sm ${PRODUK_TAB === 'produk' ? 'pri' : ''}" onclick="gantiTabProduk('produk')">Produk &amp; Batch</button>
        ${bisaKategori ? `<button class="btn sm ${PRODUK_TAB === 'kategori' ? 'pri' : ''}" onclick="gantiTabProduk('kategori')">Kategori</button>` : ''}
      </div>
    </section>
    <div id="isiProduk"></div>`;
  if (PRODUK_TAB === 'kategori') return isiKategori();
  return isiProduk();
}

function gantiTabProduk(t) { PRODUK_TAB = t; halProduk(); }

async function isiProduk() {
  PRODUK = await api('listProduk');
  const bisaUbah = ['admin', 'supervisor'].includes(ME.role);
  $('#aksi').innerHTML = bisaUbah ? `<button class="btn pri" onclick="formProduk(null)">+ Tambah produk</button>` : '';
  $('#isiProduk').innerHTML = `<div class="card">
    <div id="tabsProduk" style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap"></div>
    <div style="overflow:auto"><table id="tblProduk"></table></div></div>`;
  gambarProduk();
}

function filterProduk(p) {
  if (FILTER_PRODUK === 'aktif') return p.status === 'aktif';
  if (FILTER_PRODUK === 'draft') return p.status === 'draft';
  if (FILTER_PRODUK === 'menipis') return p.stok < p.stok_minimum;
  return true;
}

function gambarProduk() {
  const tabs = [['semua', 'Semua', PRODUK.length], ['aktif', 'Aktif', PRODUK.filter(p => p.status === 'aktif').length],
    ['draft', 'Draft', PRODUK.filter(p => p.status === 'draft').length], ['menipis', 'Stok menipis', PRODUK.filter(p => p.stok < p.stok_minimum).length]];
  $('#tabsProduk').innerHTML = tabs.map(([k, l, n]) =>
    `<button class="btn sm ${FILTER_PRODUK === k ? 'pri' : ''}" onclick="setFilterProduk('${k}')">${l} (${n})</button>`).join('');
  const list = PRODUK.filter(filterProduk);
  const pillStatus = s => `<span class="pill ${s === 'aktif' ? 'p-ok' : s === 'draft' ? 'p-warn' : 'p-mute'}">${esc(s)}</span>`;
  $('#tblProduk').innerHTML = `<thead><tr>
      <th>Produk</th><th>Barcode</th><th>Kategori</th><th class="r">Harga modal</th><th class="r">Harga jual</th>
      <th class="r">Stok</th><th>Kedaluwarsa</th><th>Status</th></tr></thead>
    <tbody>${list.length ? list.map(p => `<tr style="cursor:pointer" onclick="formProdukById('${p.id_produk}')">
      <td>${esc(p.nama)}${p.stok < p.stok_minimum ? ' <span class="pill p-bad">Menipis</span>' : ''}</td>
      <td class="mono muted">${esc(p.barcode)}</td><td class="muted">${esc(p.kategori) || '-'}</td>
      <td class="r">${fmt(p.harga_modal)}</td><td class="r">${p.harga_jual ? fmt(p.harga_jual) : '-'}</td>
      <td class="r">${fmtQty(p.stok)} ${esc(p.satuan)}</td>
      <td>${p.kedaluwarsa_terdekat ? tglTampil(p.kedaluwarsa_terdekat) + ' (' + p.sisa_hari + ' hari)' : '-'}</td>
      <td>${pillStatus(p.status)}</td></tr>`).join('')
      : '<tr><td colspan="8" class="muted">Belum ada produk di kategori ini.</td></tr>'}</tbody>`;
}
function setFilterProduk(k) { FILTER_PRODUK = k; gambarProduk(); }

function formProdukById(id) { formProduk(PRODUK.find(p => p.id_produk === id) || null); }

async function formProduk(p) {
  p = p || {};
  const daftar = (await api('listKategori')).filter(k => k.status === 'aktif').map(k => k.nama);
  if (p.kategori && !daftar.includes(p.kategori)) daftar.push(p.kategori);
  openModal(`<h3 style="margin:0 0 14px">${p.id_produk ? 'Ubah produk' : 'Produk baru'}</h3>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <label class="f" style="grid-column:1/-1">Nama produk<input id="fNama" value="${esc(p.nama || '')}"></label>
      <label class="f">Barcode (kosong = kode internal otomatis)<input id="fBarcode" class="mono" value="${esc(p.jenis_kode === 'pabrik' ? p.barcode : '')}"></label>
      <label class="f">Kategori<select id="fKategori"><option value="">(tanpa kategori)</option>${daftar.map(n => `<option ${p.kategori === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="f">Satuan<select id="fSatuan">${['pcs','kg','gram','liter','pack'].map(s => `<option ${p.satuan === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label class="f">Harga jual (Rp)<input id="fHargaJual" inputmode="numeric" value="${p.harga_jual ? fmt(p.harga_jual) : ''}" oninput="rp(this)"></label>
      <label class="f">Stok minimum<input id="fMin" inputmode="numeric" value="${p.stok_minimum || 0}"></label>
      <label class="f" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="fKed" ${p.ada_kedaluwarsa ? 'checked' : ''}> Ada tanggal kedaluwarsa</label>
      <label class="f">Status<select id="fStatus">${['draft','aktif','nonaktif'].map(s => `<option ${(p.status || 'draft') === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanProdukUI('${p.id_produk || ''}')">Simpan</button></div>`);
}

async function simpanProdukUI(id) {
  try {
    await api('simpanProduk', {
      id_produk: id, nama: $('#fNama').value, barcode: $('#fBarcode').value, kategori: $('#fKategori').value,
      satuan: $('#fSatuan').value, harga_jual: num($('#fHargaJual').value), stok_minimum: num($('#fMin').value),
      ada_kedaluwarsa: $('#fKed').checked, status: $('#fStatus').value
    });
    closeModal();
    toast('Produk disimpan.');
    halProduk();
  } catch (e) { toast(e.message); }
}

/* ---------- kategori ---------- */
let KATEGORI = [];

async function isiKategori() {
  KATEGORI = await api('listKategori');
  const bisaUbah = ['admin', 'supervisor'].includes(ME.role);
  $('#aksi').innerHTML = bisaUbah ? `<button class="btn pri" onclick="formKategori(null)">+ Tambah kategori</button>` : '';
  $('#isiProduk').innerHTML = `<div class="card"><div style="overflow:auto"><table id="tblKategori"></table></div></div>`;
  gambarKategori();
}

// Dipanggil setelah simpan atau hapus kategori: tetap di tab Kategori
function halKategori() {
  PRODUK_TAB = 'kategori';
  return halProduk();
}

function gambarKategori() {
  const bisaUbah = ['admin', 'supervisor'].includes(ME.role);
  const bisaHapus = ME.role === 'admin';
  $('#tblKategori').innerHTML = `<thead><tr><th>Nama kategori</th><th>Keterangan</th><th class="r">Jumlah produk</th><th>Status</th><th></th></tr></thead>
    <tbody>${KATEGORI.length ? KATEGORI.map(k => `<tr>
      <td><b>${esc(k.nama)}</b></td>
      <td class="muted">${esc(k.keterangan) || '-'}</td>
      <td class="r">${fmt(k.jumlah_produk)}</td>
      <td><span class="pill ${k.status === 'aktif' ? 'p-ok' : 'p-mute'}">${esc(k.status)}</span></td>
      <td class="r" style="white-space:nowrap">
        ${bisaUbah ? `<button class="btn sm" onclick="formKategoriById('${k.id_kategori}')">Ubah</button>` : ''}
        ${bisaHapus ? `<button class="btn sm" style="margin-left:6px;color:var(--bad)" onclick="konfirmasiHapusKategori('${k.id_kategori}')">Hapus</button>` : ''}
      </td></tr>`).join('') : '<tr><td colspan="5" class="muted">Belum ada kategori.</td></tr>'}</tbody>`;
}

function formKategoriById(id) { formKategori(KATEGORI.find(k => k.id_kategori === id) || null); }

function formKategori(k) {
  k = k || {};
  openModal(`<h3 style="margin:0 0 14px">${k.id_kategori ? 'Ubah kategori' : 'Kategori baru'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama kategori<input id="kNama" maxlength="40" value="${esc(k.nama || '')}"></label>
      <label class="f">Keterangan (opsional)<input id="kKet" value="${esc(k.keterangan || '')}"></label>
      <label class="f">Status<select id="kStatus">${['aktif','nonaktif'].map(s => `<option ${(k.status || 'aktif') === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <div class="muted" style="font-size:12px">Kategori nonaktif tidak muncul di pilihan produk baru, tetapi produk lama tetap memakainya.</div>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanKategoriUI('${k.id_kategori || ''}')">Simpan</button></div>`);
}

async function simpanKategoriUI(id) {
  try {
    await api('simpanKategori', { id_kategori: id, nama: $('#kNama').value, keterangan: $('#kKet').value, status: $('#kStatus').value });
    closeModal();
    toast('Kategori disimpan.');
    halKategori();
  } catch (e) { toast(e.message); }
}

function konfirmasiHapusKategori(id) {
  const k = KATEGORI.find(x => x.id_kategori === id);
  if (!k) return;
  openModal(`<h3 style="margin:0 0 10px">Hapus kategori?</h3>
    <p>Kategori <b>${esc(k.nama)}</b> akan dihapus permanen.</p>
    ${k.jumlah_produk ? `<p class="bad">Kategori ini dipakai ${k.jumlah_produk} produk, sehingga tidak bisa dihapus. Ubah statusnya menjadi nonaktif saja.</p>` : ''}
    <div class="row-end" style="margin-top:14px">
      <button class="btn" onclick="closeModal()">Batal</button>
      ${k.jumlah_produk ? '' : `<button class="btn pri" style="background:var(--bad);border-color:var(--bad)" onclick="hapusKategoriUI('${id}')">Hapus</button>`}
    </div>`);
}

async function hapusKategoriUI(id) {
  try {
    await api('hapusKategori', id);
    closeModal();
    toast('Kategori dihapus.');
    halKategori();
  } catch (e) { toast(e.message); }
}

/* ---------- pembelian ---------- */
const SATUAN = ['pcs','kg','gram','liter','pack'];
let BELI = [], HASIL_BELI = [], KATEGORI_BELI = [], SUPPLIER_BELI = [];

async function halPembelian() {
  [SUPPLIER_BELI, KATEGORI_BELI] = await Promise.all([
    api('listSupplier').then(l => l.filter(s => s.status === 'aktif')),
    api('listKategori').then(l => l.filter(k => k.status === 'aktif').map(k => k.nama))
  ]);
  BELI = [];
  $('#view').innerHTML = `
    <section class="card col" style="gap:16px">
      <div class="row-wrap" style="justify-content:space-between">
        <div class="row-wrap">
          <h2 style="margin:0;font-size:20px">Faktur Pembelian Baru</h2>
          <span class="pill p-warn">Draft</span>
        </div>
        <span class="muted small">Harga modal dihitung rata-rata tertimbang saat finalisasi</span>
      </div>
      <div class="grid3">
        <label class="f">Nomor Faktur<input id="noFaktur" class="mono"></label>
        <label class="f">Supplier<select id="idSupplier"><option value="">Pilih supplier</option>
          ${SUPPLIER_BELI.map(s => `<option value="${esc(s.id_supplier)}">${esc(s.nama)}</option>`).join('')}</select></label>
        <label class="f">Tanggal Masuk<input id="tglFaktur" type="date" value="${hariIni()}"></label>
      </div>
    </section>

    <section class="card row-wrap" style="justify-content:space-between;align-items:flex-start">
      <div style="flex:1;min-width:260px">
        <div class="scan-input">${svg(IKON_SCAN, 20)}<input id="cariBeli" autocomplete="off" placeholder="Scan barcode atau ketik nama produk untuk ditambahkan ke faktur..."></div>
        <div id="hasilBeli" class="gap-top"></div>
      </div>
      <button class="btn" onclick="formProdukBaru('')">${svg(IKON_TAMBAH)} Tambah Produk Baru</button>
    </section>

    <section class="card flush">
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Produk</th><th>Kode</th><th class="r">Qty Masuk</th><th class="r">Harga Beli</th>
            <th>Kedaluwarsa</th><th class="r">Modal Baru</th><th class="r">Subtotal</th><th></th>
          </tr></thead>
          <tbody id="baris"></tbody>
        </table>
      </div>
      <div class="row" style="padding:16px;border-top:1px solid var(--line);background:var(--surface-low);flex-wrap:wrap;gap:12px">
        <div>
          <div class="muted small" id="ringkasBeli">Total Faktur (0 unit masuk • 0 item)</div>
          <div class="total" id="totalBeli">Rp0</div>
        </div>
        <div class="row-end">
          <button class="btn" onclick="simpanDraftUI()">Simpan Draft</button>
          <button class="btn pri" onclick="simpanBeliUI()">${svg(IKON_CENTANG)} Finalisasi Faktur</button>
        </div>
      </div>
    </section>

    <section class="card flush">
      <div class="card-h"><b>Faktur Pembelian Terbaru</b></div>
      <div id="riwayatBeli"></div>
    </section>`;

  $('#cariBeli').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); cariBeli(); } });
  gambarBaris();
  muatRiwayatBeli();
  $('#cariBeli').focus();
}

async function muatRiwayatBeli() {
  try {
    const list = await api('listPembelian');
    $('#riwayatBeli').innerHTML = list.length ? list.map(r => `<div class="row" style="padding:12px 16px;border-top:1px solid var(--line);flex-wrap:wrap">
        <div class="row-wrap"><span class="mono">${esc(r.no_faktur)}</span><span>${esc(r.supplier) || '-'}</span><span class="muted small">${tglTampil(r.tanggal)}</span></div>
        <div class="row-wrap"><b>Rp${fmt(r.total)}</b>
          <span class="pill ${r.status === 'final' ? 'p-ok' : 'p-warn'}">${r.status === 'final' ? 'Final' : 'Draft'}</span>
          ${r.status === 'draft' ? `<button class="btn sm" onclick="lanjutDraft('${esc(r.no_faktur)}')">Lanjutkan</button>` : ''}
        </div></div>`).join('')
      : '<p class="muted" style="padding:16px">Belum ada faktur.</p>';
  } catch (e) { $('#riwayatBeli').innerHTML = `<p class="bad" style="padding:16px">${esc(e.message)}</p>`; }
}

async function cariBeli() {
  const q = $('#cariBeli').value.trim();
  const box = $('#hasilBeli');
  if (!q) { box.innerHTML = ''; return; }
  try {
    const list = await api('cariProdukBeli', q);
    const exact = list.find(p => p.barcode === q);
    if (exact) { tambahDariProduk(exact); $('#cariBeli').value = ''; box.innerHTML = ''; return; }
    HASIL_BELI = list;
    box.innerHTML = list.length
      ? `<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden">` + list.map((p, i) => `<div class="row" style="padding:10px 12px;border-bottom:1px solid var(--line);cursor:pointer;background:var(--surface)" onclick="pilihBeli(${i})">
          <span>${esc(p.nama)}<div class="muted small"><span class="mono">${esc(p.barcode)}</span> · stok ${fmtQty(p.stok)} ${esc(p.satuan)}</div></span>
          <span class="pill ${p.status === 'aktif' ? 'p-ok' : p.status === 'draft' ? 'p-warn' : 'p-mute'}">${esc(p.status)}</span></div>`).join('') + '</div>'
        + `<div style="padding-top:10px"><button class="btn sm" onclick="formProdukBaru($('#cariBeli').value.trim())">+ Tambah sebagai produk baru</button></div>`
      : `<p class="muted">Produk tidak ditemukan. <button class="btn sm" onclick="formProdukBaru($('#cariBeli').value.trim())">+ Tambah sebagai produk baru</button></p>`;
  } catch (e) { toast(e.message); }
}

function pilihBeli(i) {
  tambahDariProduk(HASIL_BELI[i]);
  $('#cariBeli').value = '';
  $('#hasilBeli').innerHTML = '';
  $('#cariBeli').focus();
}

function tambahDariProduk(p) {
  if (BELI.some(b => b.id_produk === p.id_produk)) { toast('Produk sudah ada di faktur. Ubah qty-nya di tabel.'); return; }
  BELI.push({
    id_produk: p.id_produk, barcode: p.barcode, nama: p.nama, satuan: p.satuan, kategori: p.kategori,
    ada_kedaluwarsa: p.ada_kedaluwarsa, stok: p.stok, harga_modal: p.harga_modal,
    qty: '', harga_beli: '', tanggal_kedaluwarsa: ''
  });
  gambarBaris();
}

// Form produk baru: produk dibuat saat faktur difinalisasi, berstatus draft
function formProdukBaru(awal) {
  const numerik = /^\d+$/.test(awal);
  openModal(`<h3 style="margin:0 0 14px">Tambah produk baru ke faktur</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama produk<input id="pbNama" value="${esc(numerik ? '' : awal)}"></label>
      <label class="f">Barcode pabrik (kosong = kode internal)<input id="pbBarcode" class="mono" value="${esc(numerik ? awal : '')}"></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <label class="f">Satuan<select id="pbSatuan">${SATUAN.map(s => `<option>${s}</option>`).join('')}</select></label>
        <label class="f">Kategori<select id="pbKategori"><option value="">(tanpa kategori)</option>${KATEGORI_BELI.map(n => `<option>${esc(n)}</option>`).join('')}</select></label>
      </div>
      <label class="check"><input type="checkbox" id="pbKed"> Ada tanggal kedaluwarsa (per batch)</label>
      <div class="muted small">Produk baru berstatus draft sampai harga jual diisi di menu Produk &amp; Batch.</div>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="tambahBarisBaruUI()">Tambahkan ke faktur</button>
    </div>`);
}

function tambahBarisBaruUI() {
  const nama = $('#pbNama').value.trim();
  if (!nama) return toast('Nama produk wajib diisi.');
  BELI.push({
    id_produk: '', barcode: $('#pbBarcode').value.trim(), nama: nama, satuan: $('#pbSatuan').value,
    kategori: $('#pbKategori').value, ada_kedaluwarsa: $('#pbKed').checked, stok: 0, harga_modal: 0,
    qty: '', harga_beli: '', tanggal_kedaluwarsa: ''
  });
  closeModal();
  $('#cariBeli').value = '';
  $('#hasilBeli').innerHTML = '';
  gambarBaris();
}

// Modal baru = rata-rata tertimbang: (stok lama x modal lama + qty x harga) / (stok lama + qty)
function modalBaru(b) {
  const q = dec(b.qty), h = num(b.harga_beli);
  if (!q || !h) return null;
  const stokLama = b.id_produk ? Number(b.stok) || 0 : 0;
  const modalLama = b.id_produk ? Number(b.harga_modal) || 0 : 0;
  return Math.round((stokLama * modalLama + q * h) / (stokLama + q));
}

function gambarBaris() {
  $('#baris').innerHTML = BELI.length ? BELI.map((b, i) => `<tr>
    <td>
      <div class="fw">${esc(b.nama)}</div>
      <div class="muted small">Satuan: ${esc(b.satuan)}${b.id_produk ? '' : ' · <span class="pill p-info">Produk baru</span>'}</div>
    </td>
    <td class="mono muted small">${b.barcode ? esc(b.barcode) : (b.id_produk ? '-' : 'Kode internal')}</td>
    <td class="r"><input class="cell r" inputmode="decimal" value="${esc(b.qty)}" oninput="BELI[${i}].qty=this.value;hitungBeli()"></td>
    <td class="r"><input class="cell r mono" inputmode="numeric" value="${esc(b.harga_beli)}" oninput="rp(this);BELI[${i}].harga_beli=this.value;hitungBeli()"></td>
    <td>${b.ada_kedaluwarsa
      ? `<input type="date" class="cell tgl" value="${esc(b.tanggal_kedaluwarsa)}" onchange="BELI[${i}].tanggal_kedaluwarsa=this.value">`
      : '<span class="muted small">Non-batch</span>'}</td>
    <td class="r mono" id="modal-${i}">-</td>
    <td class="r fw" id="sub-${i}">Rp0</td>
    <td class="r"><button class="icon-btn danger" onclick="hapusBaris(${i})" aria-label="Hapus">${svg(IKON_TONG, 16)}</button></td>
  </tr>`).join('')
    : '<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">Belum ada barang. Cari produk di atas, atau tambah produk baru.</td></tr>';
  hitungBeli();
}

// Hanya memperbarui angka, supaya kursor di input tidak hilang saat mengetik
function hitungBeli() {
  let total = 0, unit = 0;
  BELI.forEach((b, i) => {
    const q = dec(b.qty), h = num(b.harga_beli);
    const sub = Math.round(q * h);
    total += sub; unit += q;
    const m = modalBaru(b);
    const elM = document.getElementById('modal-' + i), elS = document.getElementById('sub-' + i);
    if (elM) elM.textContent = m === null ? '-' : 'Rp' + fmt(m);
    if (elS) elS.textContent = 'Rp' + fmt(sub);
  });
  $('#totalBeli').textContent = 'Rp' + fmt(Math.round(total));
  $('#ringkasBeli').textContent = `Total Faktur (${fmtQty(unit)} unit masuk • ${BELI.length} item)`;
}

function hapusBaris(i) { BELI.splice(i, 1); gambarBaris(); }

function ambilFormFaktur() {
  return {
    no_faktur: $('#noFaktur').value.trim(),
    id_supplier: $('#idSupplier').value,
    tanggal: $('#tglFaktur').value,
    items: BELI.map(b => ({
      id_produk: b.id_produk, barcode: b.barcode, nama: b.nama, satuan: b.satuan, kategori: b.kategori,
      qty: dec(b.qty), harga_beli: num(b.harga_beli), ada_kedaluwarsa: b.ada_kedaluwarsa,
      tanggal_kedaluwarsa: b.tanggal_kedaluwarsa
    }))
  };
}

async function simpanDraftUI() {
  const f = ambilFormFaktur();
  if (!f.no_faktur) return toast('Nomor faktur wajib diisi.');
  try {
    const r = await api('simpanDraftPembelian', f);
    toast(`Draft ${r.no_faktur} disimpan.`);
    muatRiwayatBeli();
  } catch (e) { toast(e.message); }
}

async function simpanBeliUI() {
  const f = ambilFormFaktur();
  if (!f.items.length) return toast('Faktur belum berisi barang.');
  try {
    const r = await api('simpanPembelian', f);
    toast(`Faktur ${r.no_faktur} final. Total Rp${fmt(r.total)}`);
    halPembelian();
  } catch (e) { toast(e.message); }
}

async function lanjutDraft(noFaktur) {
  try {
    const d = await api('getDraftPembelian', noFaktur);
    await halPembelian();
    $('#noFaktur').value = d.no_faktur;
    $('#idSupplier').value = d.id_supplier;
    $('#tglFaktur').value = d.tanggal;
    BELI = d.items.map(it => ({
      id_produk: it.id_produk, barcode: it.barcode, nama: it.nama, satuan: it.satuan, kategori: it.kategori,
      ada_kedaluwarsa: it.ada_kedaluwarsa, stok: it.stok, harga_modal: it.harga_modal,
      qty: String(it.qty), harga_beli: fmt(it.harga_beli), tanggal_kedaluwarsa: it.tanggal_kedaluwarsa
    }));
    gambarBaris();
  } catch (e) { toast(e.message); }
}

/* ---------- mutasi & opname ---------- */
let MUT_TAB = 'mutasi', MUT_FILTER = '', OPN_AKTIF = null, OPN_DATA = null;
const OPSI_FILTER = [['', 'Semua Jenis'], ['masuk', 'Masuk (Pembelian)'], ['keluar_jual', 'Keluar Jual'],
  ['retur_masuk', 'Retur Masuk'], ['retur_keluar', 'Retur ke Supplier'], ['rusak_kedaluwarsa', 'Rusak / Kedaluwarsa'], ['penyesuaian', 'Penyesuaian Opname']];
const JENIS_PILL = { masuk: 'p-ok', keluar_jual: 'p-warn', retur_masuk: 'p-info', retur_keluar: 'p-warn', rusak_kedaluwarsa: 'p-bad', penyesuaian: 'p-warn' };
const pillOpname = s => s === 'final' ? '<span class="pill p-ok">Final</span>'
  : s === 'menunggu_pemilik' ? '<span class="pill p-info">Menunggu Pemilik</span>'
  : '<span class="pill p-warn">Draft</span>';

async function halMutasi() {
  const bisaCatat = ['admin', 'supervisor'].includes(ME.role);
  $('#aksi').innerHTML = bisaCatat
    ? `<button class="btn" onclick="formRusak('rusak')">${svg(IKON_PERINGATAN)} Catat Rusak</button>
       <button class="btn" onclick="formRusak('retur')">Retur ke Supplier</button>
       <button class="btn pri" onclick="formMulaiOpname()">${svg(IKON_OPNAME)} Mulai Opname</button>`
    : '';
  $('#view').innerHTML = `
    <section class="card row-wrap" style="justify-content:space-between">
      <div class="tabs" role="tablist">
        ${[['mutasi', 'Riwayat Mutasi'], ['opname', 'Stok Opname'], ['rusak', 'Rusak & Kedaluwarsa']]
          .map(([k, l]) => `<button class="btn sm ${MUT_TAB === k ? 'pri' : ''}" role="tab" aria-selected="${MUT_TAB === k}" onclick="gantiTabMutasi('${k}')">${l}</button>`).join('')}
      </div>
    </section>
    <div id="bannerOpname"></div>
    <div id="isiMutasi"></div>`;

  const ops = await api('listOpname');
  const menunggu = ops.find(o => o.status === 'menunggu_pemilik');
  $('#bannerOpname').innerHTML = menunggu
    ? `<div class="alert warn-alert" style="align-items:center">
         <div style="flex:1"><b>Opname ${esc(menunggu.id_opname)}</b> (${esc(menunggu.kategori || 'semua kategori')}) memiliki selisih di atas batas dan menunggu persetujuan Pemilik.</div>
         <button class="link" onclick="bukaOpname('${esc(menunggu.id_opname)}')">Tinjau Opname</button>
       </div>`
    : '';
  await renderIsiMutasi();
}

async function gantiTabMutasi(t) {
  MUT_TAB = t; OPN_AKTIF = null;
  await halMutasi();
}

async function renderIsiMutasi() {
  const box = $('#isiMutasi');
  box.innerHTML = '<p class="muted">Memuat…</p>';
  try {
    if (MUT_TAB === 'mutasi') {
      const list = await api('listMutasi', MUT_FILTER, 200);
      box.innerHTML = `<section class="card flush">
        <div class="card-h">
          <div><b>Log Mutasi Stok (Immutable)</b>
            <div class="muted small">Setiap perubahan stok tercatat berurutan dengan saldo sebelum dan sesudah</div></div>
          <select style="width:auto" onchange="MUT_FILTER=this.value;renderIsiMutasi()" aria-label="Filter jenis mutasi">
            ${OPSI_FILTER.map(([v, l]) => `<option value="${v}" ${MUT_FILTER === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </div>
        ${tabelMutasi(list)}
      </section>`;
    } else if (MUT_TAB === 'opname') {
      if (OPN_AKTIF) return renderEditorOpname();
      const list = await api('listOpname');
      box.innerHTML = `<section class="card flush">
        <div class="card-h"><div><b>Daftar Stok Opname</b>
          <div class="muted small">Selisih di atas batas unit menunggu persetujuan Pemilik</div></div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Nomor</th><th>Tanggal</th><th>Kategori</th><th>Status</th><th class="r">Selisih Qty</th><th class="r">Selisih Nilai</th><th></th></tr></thead>
          <tbody>${list.length ? list.map(o => `<tr>
            <td class="mono">${esc(o.id_opname)}</td>
            <td>${tglTampil(o.tanggal)}</td>
            <td>${esc(o.kategori) || 'Semua'}</td>
            <td>${pillOpname(o.status)}</td>
            <td class="r fw">${fmtQty(o.total_selisih_qty)}</td>
            <td class="r">Rp${fmt(o.total_selisih_nilai)}</td>
            <td class="r"><button class="btn sm" onclick="bukaOpname('${esc(o.id_opname)}')">Buka</button></td>
          </tr>`).join('') : '<tr><td colspan="7" class="muted">Belum ada stok opname.</td></tr>'}</tbody>
        </table></div></section>`;
    } else {
      const list = await api('listMutasi', 'rusak_kedaluwarsa', 200);
      box.innerHTML = `<section class="card flush">
        <div class="card-h"><div><b>Barang Rusak &amp; Kedaluwarsa</b>
          <div class="muted small">Dikeluarkan dari stok dan dicatat sebagai biaya kerugian barang</div></div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Waktu</th><th>Produk</th><th class="r">Qty</th><th>Keterangan</th><th>Petugas</th></tr></thead>
          <tbody>${list.length ? list.map(m => `<tr>
            <td class="small muted">${wktTampil(m.waktu)}</td>
            <td class="fw">${esc(m.produk)}</td>
            <td class="r bad fw">${fmtQty(m.qty)}</td>
            <td>${esc(m.keterangan) || '-'}</td>
            <td>${esc(m.petugas)}</td>
          </tr>`).join('') : '<tr><td colspan="5" class="muted">Belum ada catatan barang rusak.</td></tr>'}</tbody>
        </table></div></section>`;
    }
  } catch (e) { box.innerHTML = `<p class="bad">${esc(e.message)}</p>`; }
}

function tabelMutasi(list) {
  return `<div class="table-wrap"><table>
    <thead><tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th class="r">Qty</th><th class="r">Sebelum</th><th class="r">Sesudah</th><th>Referensi</th><th>Petugas</th></tr></thead>
    <tbody>${list.length ? list.map(m => `<tr>
      <td class="small muted">${wktTampil(m.waktu)}</td>
      <td class="fw">${esc(m.produk)}</td>
      <td><span class="pill ${JENIS_PILL[m.jenis] || 'p-mute'}">${esc(m.jenis_label)}</span></td>
      <td class="r fw ${m.qty > 0 ? 'ok-text' : 'bad'}">${m.qty > 0 ? '+' : ''}${fmtQty(m.qty)}</td>
      <td class="r muted">${fmtQty(m.stok_sebelum)}</td>
      <td class="r">${fmtQty(m.stok_sesudah)}</td>
      <td class="mono small muted">${esc(m.referensi) || '-'}</td>
      <td>${esc(m.petugas)}</td>
    </tr>`).join('') : '<tr><td colspan="8" class="muted">Belum ada mutasi.</td></tr>'}</tbody>
  </table></div>`;
}

function bukaOpname(id) { OPN_AKTIF = id; MUT_TAB = 'opname'; halMutasi(); }
function kembaliOpname() { OPN_AKTIF = null; halMutasi(); }

async function renderEditorOpname() {
  const o = await api('getOpname', OPN_AKTIF);
  OPN_DATA = o;
  const bisaIsi = o.status === 'draft' && ['admin', 'supervisor'].includes(ME.role);
  const bisaSetuju = o.status === 'menunggu_pemilik' && ME.role === 'pemilik';
  $('#isiMutasi').innerHTML = `<section class="card flush">
    <div class="card-h">
      <div class="row-wrap">
        <button class="btn sm" onclick="kembaliOpname()">← Daftar</button>
        <b class="mono">${esc(o.id_opname)}</b> ${pillOpname(o.status)}
        <span class="muted small">${tglTampil(o.tanggal)} · ${esc(o.kategori || 'Semua kategori')}</span>
      </div>
      <div class="row-end">
        ${bisaIsi ? `<button class="btn" onclick="simpanFisikOpnameUI()">Simpan Hitungan</button>
          <button class="btn pri" onclick="finalisasiOpnameUI()">Finalisasi</button>` : ''}
        ${bisaSetuju ? `<button class="btn pri" onclick="setujuiOpnameUI()">Setujui Selisih</button>` : ''}
      </div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Produk</th><th class="r">Stok Sistem</th><th class="r">Stok Fisik</th><th class="r">Selisih</th><th class="r">Nilai Selisih</th></tr></thead>
      <tbody>${o.detail.map(d => `<tr data-pid="${esc(d.id_produk)}">
        <td><div class="fw">${esc(d.nama)}</div><div class="muted small">${esc(d.kategori)} · ${esc(d.satuan)}</div></td>
        <td class="r">${fmtQty(d.stok_sistem)}</td>
        <td class="r">${bisaIsi
          ? `<input class="cell r fisik" inputmode="decimal" value="${d.stok_fisik === null ? '' : esc(String(d.stok_fisik))}" oninput="hitungSelisihOpname(this)">`
          : (d.stok_fisik === null ? '-' : fmtQty(d.stok_fisik))}</td>
        <td class="r fw selisih">${d.selisih === null ? '-' : fmtQty(d.selisih)}</td>
        <td class="r nilai">${d.selisih === null ? '-' : 'Rp' + fmt(Math.round(d.selisih * d.harga_modal))}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    <div class="row" style="padding:14px 16px;border-top:1px solid var(--line);background:var(--surface-low);flex-wrap:wrap;gap:12px">
      <span class="muted">Total selisih: <b>${fmtQty(o.total_selisih_qty)}</b> unit</span>
      <span class="muted">Nilai: <b>Rp${fmt(o.total_selisih_nilai)}</b></span>
    </div>
  </section>`;
}

function hitungSelisihOpname(el) {
  const tr = el.closest('tr');
  const d = OPN_DATA.detail.find(x => x.id_produk === tr.dataset.pid);
  const v = el.value.trim() === '' ? null : dec(el.value);
  const sel = v === null ? null : v - d.stok_sistem;
  tr.querySelector('.selisih').textContent = sel === null ? '-' : fmtQty(sel);
  tr.querySelector('.nilai').textContent = sel === null ? '-' : 'Rp' + fmt(Math.round(sel * d.harga_modal));
}

function kumpulFisik() {
  return [...document.querySelectorAll('#isiMutasi tr[data-pid]')].map(tr => {
    const v = tr.querySelector('.fisik').value.trim();
    return { id_produk: tr.dataset.pid, stok_fisik: v === '' ? '' : dec(v) };
  });
}

async function simpanFisikOpnameUI() {
  try {
    await api('simpanOpnameFisik', OPN_AKTIF, kumpulFisik());
    toast('Hitungan disimpan.');
    renderEditorOpname();
  } catch (e) { toast(e.message); }
}

async function finalisasiOpnameUI() {
  try {
    await api('simpanOpnameFisik', OPN_AKTIF, kumpulFisik());
    const r = await api('finalisasiOpname', OPN_AKTIF);
    toast(r.status === 'final'
      ? 'Opname difinalisasi dan stok disesuaikan.'
      : 'Ada selisih di atas batas. Menunggu persetujuan Pemilik.');
    halMutasi();
  } catch (e) { toast(e.message); }
}

async function setujuiOpnameUI() {
  try {
    await api('setujuiOpname', OPN_AKTIF);
    toast('Selisih disetujui dan stok disesuaikan.');
    OPN_AKTIF = null;
    MUT_TAB = 'opname';
    halMutasi();
  } catch (e) { toast(e.message); }
}

async function formMulaiOpname() {
  try {
    const kategori = await api('listKategori');
    openModal(`<h3 style="margin:0 0 14px">Mulai stok opname</h3>
      <div style="display:grid;gap:12px">
        <label class="f">Cakupan<select id="moKategori"><option value="">Semua kategori</option>${kategori.filter(k => k.status === 'aktif').map(k => `<option>${esc(k.nama)}</option>`).join('')}</select></label>
        <div class="muted small">Stok sistem diambil saat opname dibuat. Isi stok fisik sesuai hitungan di rak, lalu finalisasi.</div>
      </div>
      <div class="row-end" style="margin-top:16px">
        <button class="btn" onclick="closeModal()">Batal</button>
        <button class="btn pri" onclick="mulaiOpnameUI()">Mulai</button>
      </div>`);
  } catch (e) { toast(e.message); }
}

async function mulaiOpnameUI() {
  try {
    const id = await api('mulaiOpname', $('#moKategori').value);
    closeModal();
    OPN_AKTIF = id; MUT_TAB = 'opname';
    halMutasi();
  } catch (e) { toast(e.message); }
}

async function formRusak(mode = 'rusak') {
  const retur = mode === 'retur';
  try {
    PRODUK = await api('listProduk');
    const aktif = PRODUK.filter(p => p.status === 'aktif' && p.stok > 0);
    openModal(`<h3 style="margin:0 0 14px">${retur ? 'Retur barang ke supplier' : 'Catat barang rusak / kedaluwarsa'}</h3>
      <div style="display:grid;gap:12px">
        <label class="f">Produk<select id="crProduk" onchange="muatBatchRusak()"><option value="">Pilih produk</option>
          ${aktif.map(p => `<option value="${esc(p.id_produk)}" data-ada="${p.ada_kedaluwarsa ? 'ya' : 'tidak'}">${esc(p.nama)} (stok ${fmtQty(p.stok)} ${esc(p.satuan)})</option>`).join('')}
        </select></label>
        <div id="crBatchWrap"></div>
        <label class="f">Qty dikeluarkan<input id="crQty" inputmode="decimal"></label>
        <label class="f">${retur ? 'Keterangan retur' : 'Alasan'}<input id="crAlasan" placeholder="${retur ? 'Contoh: barang cacat, dikembalikan ke supplier' : 'Contoh: kedaluwarsa, kemasan rusak, pecah'}"></label>
      </div>
      <div class="row-end" style="margin-top:16px">
        <button class="btn" onclick="closeModal()">Batal</button>
        <button class="btn pri" onclick="simpanRusakUI('${mode}')">Simpan</button>
      </div>`);
  } catch (e) { toast(e.message); }
}

async function simpanRusakUI(mode = 'rusak') {
  const retur = mode === 'retur';
  const sel = $('#crProduk');
  const opt = sel.selectedOptions[0];
  const batch = opt && opt.dataset.ada === 'ya' && $('#crBatch') ? $('#crBatch').value : '';
  try {
    await api(retur ? 'catatReturKeluar' : 'catatRusak', sel.value, batch, dec($('#crQty').value), $('#crAlasan').value.trim());
    closeModal();
    toast(retur ? 'Retur ke supplier tercatat.' : 'Barang rusak tercatat.');
    MUT_TAB = 'rusak';
    halMutasi();
  } catch (e) { toast(e.message); }
}

async function muatBatchRusak() {
  const opt = $('#crProduk').selectedOptions[0];
  const wrap = $('#crBatchWrap');
  wrap.innerHTML = '';
  if (!opt || !opt.value) return;
  if (opt.dataset.ada !== 'ya') { wrap.innerHTML = '<p class="muted small">Produk tanpa kedaluwarsa, tidak memakai batch.</p>'; return; }
  try {
    const list = await api('listBatchAktif', opt.value);
    wrap.innerHTML = list.length
      ? `<label class="f">Batch<select id="crBatch">${list.map(b => `<option value="${esc(b.id_batch)}">Kedaluwarsa ${tglTampil(b.tanggal_kedaluwarsa)} · sisa ${fmtQty(b.qty_sisa)}</option>`).join('')}</select></label>`
      : '<p class="bad small">Tidak ada batch aktif untuk produk ini.</p>';
  } catch (e) { toast(e.message); }
}

/* ---------- riwayat shift ---------- */
async function halRiwayatShift() {
  const sampai = hariIni();
  const dari = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
    .toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });

  $('#sub').textContent = ME.role === 'kasir'
    ? 'Riwayat shift Anda'
    : 'Riwayat shift seluruh kasir';
  $('#view').innerHTML = `
    <section class="card row-wrap" style="gap:10px;align-items:flex-end;margin-bottom:14px">
      <label class="f">Dari<input type="date" id="shiftDari" value="${dari}"></label>
      <label class="f">Sampai<input type="date" id="shiftSampai" value="${sampai}"></label>
      <button class="btn pri" onclick="muatRiwayatShift()">Tampilkan</button>
      <span class="muted small">Maksimal 300 shift. Kasir hanya melihat shiftnya sendiri.</span>
    </section>
    <section class="card flush"><div class="table-wrap"><table id="tblRiwayatShift"></table></div></section>`;

  await muatRiwayatShift();
}

async function muatRiwayatShift() {
  let daftarShift;
  try {
    daftarShift = await api('listRiwayatShift', {
      dari: $('#shiftDari').value,
      sampai: $('#shiftSampai').value
    });
  } catch (e) {
    toast(e.message);
    return;
  }

  const rupiah = nilai => nilai === null ? '—' : `Rp${fmt(nilai)}`;
  const statusShift = shift => {
    if (!shift.waktu_tutup) return '<span class="pill p-info">Aktif</span>';
    if (shift.uang_fisik === null) return '<span class="pill p-warn">Belum dihitung</span>';
    return '<span class="pill p-ok">Ditutup</span>';
  };

  $('#tblRiwayatShift').innerHTML = `<thead><tr>
      <th>Buka</th><th>Tutup</th><th>Kasir</th><th class="r">Modal awal</th>
      <th class="r">Perkiraan</th><th class="r">Fisik</th><th class="r">Selisih</th><th>Status</th></tr></thead>
    <tbody>${daftarShift.length ? daftarShift.map(shift => {
      const selisih = shift.selisih === null
        ? '—'
        : `${shift.selisih > 0 ? '+' : shift.selisih < 0 ? '−' : ''}Rp${fmt(Math.abs(shift.selisih))}`;
      const kelasSelisih = shift.selisih === null ? 'muted' : shift.selisih === 0 ? 'ok-text' : 'bad';

      return `<tr>
        <td class="small muted">${wktTampil(shift.waktu_buka)}</td>
        <td class="small muted">${wktTampil(shift.waktu_tutup)}</td>
        <td>${esc(shift.kasir)}</td>
        <td class="r">${rupiah(shift.uang_awal)}</td>
        <td class="r">${rupiah(shift.uang_seharusnya)}</td>
        <td class="r">${rupiah(shift.uang_fisik)}</td>
        <td class="r fw ${kelasSelisih}">${selisih}</td>
        <td>${statusShift(shift)}</td>
      </tr>`;
    }).join('') : '<tr><td colspan="8" class="muted">Tidak ada shift pada rentang tanggal ini.</td></tr>'}</tbody>`;
}

/* ---------- riwayat transaksi ---------- */
let RIWAYAT = [];

async function halRiwayat() {
  if (ME.role === 'pemilik') return halRingkasanPemilik();

  const kasirSaja = ME.role === 'kasir';
  const kasirOpsi = kasirSaja ? [] : await api('listUserTransaksi');
  const hari = hariIni();

  $('#sub').textContent = kasirSaja ? 'Transaksi Anda hari ini' : 'Semua transaksi penjualan';
  $('#view').innerHTML = `
    <section class="card col" style="gap:12px">
      <div class="row-wrap">
        <label class="f">Dari<input type="date" id="rDari" value="${hari}" ${kasirSaja ? 'disabled' : ''}></label>
        <label class="f">Sampai<input type="date" id="rSampai" value="${hari}" ${kasirSaja ? 'disabled' : ''}></label>
        ${kasirSaja ? '' : `<label class="f">Kasir<select id="rKasir"><option value="">Semua kasir</option>${kasirOpsi.map(u => `<option value="${esc(u.id_user)}">${esc(u.nama)}</option>`).join('')}</select></label>`}
        <label class="f">Metode<select id="rMetode"><option value="">Semua</option><option>Tunai</option><option>QRIS</option><option>Transfer</option></select></label>
        <label class="f">Status<select id="rStatus"><option value="">Semua</option><option value="selesai">Selesai</option><option value="void">Void</option></select></label>
        <button class="btn pri" onclick="muatRiwayat()">Tampilkan</button>
      </div>
      ${kasirSaja ? '<div class="muted small">Anda hanya melihat transaksi Anda sendiri hari ini.</div>' : ''}
    </section>
    <section class="card flush"><div class="table-wrap"><table id="tblRiwayat"></table></div></section>`;
  muatRiwayat();
}

async function muatRiwayat() {
  const f = {
    dari: $('#rDari').value, sampai: $('#rSampai').value,
    kasir: $('#rKasir') ? $('#rKasir').value : '',
    metode: $('#rMetode').value, status: $('#rStatus').value
  };
  try {
    RIWAYAT = await api('listRiwayat', f);
  } catch (e) { toast(e.message); return; }

  const badge = s => s === 'void' ? '<span class="pill p-bad">Void</span>' : '<span class="pill p-ok">Selesai</span>';
  $('#tblRiwayat').innerHTML = `<thead><tr>
      <th>No. Struk</th><th>Waktu</th><th>Kasir</th><th>Pelanggan</th><th class="r">Total</th><th>Metode</th><th>Status</th></tr></thead>
    <tbody>${RIWAYAT.length ? RIWAYAT.map(t => `<tr style="cursor:pointer" onclick="bukaDetailTransaksi('${esc(t.no_struk)}')">
      <td class="mono">${esc(t.no_struk)}</td>
      <td class="small muted">${wktTampil(t.waktu)}</td>
      <td>${esc(t.kasir)}</td>
      <td>${esc(t.pelanggan) || '-'}</td>
      <td class="r fw ${t.status === 'void' ? 'muted' : ''}" style="${t.status === 'void' ? 'text-decoration:line-through' : ''}">Rp${fmt(t.total)}</td>
      <td>${esc(t.metode)}</td>
      <td>${badge(t.status)}${t.status === 'void' ? `<div class="muted small">${esc(t.alasan_void)}</div>` : ''}</td>
    </tr>`).join('') : '<tr><td colspan="7" class="muted">Tidak ada transaksi pada filter ini.</td></tr>'}</tbody>`;
}

async function bukaDetailTransaksi(no) {
  try {
    const d = await api('getDetailTransaksi', no);
    const bisaVoid = ME.role === 'supervisor' && d.status === 'selesai';
    openModal(`<div class="struk">
      <div class="center"><b>${esc(TOKO.nama_toko)}</b>
        <div class="muted small">${esc(d.no_struk)}</div>
        <div class="muted small">${esc(d.waktu)} · ${esc(d.kasir)}</div>
        ${d.pelanggan ? `<div class="muted small">Pelanggan: ${esc(d.pelanggan)}</div>` : ''}
      </div>
      ${d.status === 'void' ? `<div class="center bad fw">VOID: ${esc(d.alasan_void)} (oleh ${esc(d.void_oleh)})</div>` : ''}
      <div style="margin-top:8px">
        ${d.items.map(i => `<div style="padding:4px 0">
          <div>${esc(i.nama)}</div>
          <div class="row"><span class="muted small">${fmtQty(i.qty)} ${esc(i.satuan)} × ${fmt(i.harga_jual)}</span><span>${fmt(i.subtotal)}</span></div>
        </div>`).join('')}
      </div>
      <div class="row"><span>Subtotal</span><span>Rp${fmt(d.subtotal)}</span></div>
      ${d.diskon ? `<div class="row"><span>Diskon kasir</span><span>−Rp${fmt(d.diskon)}</span></div>` : ''}
      ${d.diskon_promo ? `<div class="row"><span>Promo ${esc(d.kode_promo)}</span><span>−Rp${fmt(d.diskon_promo)}</span></div>` : ''}
      ${d.poin_potongan ? `<div class="row"><span>Tukar poin (${fmt(d.poin_dipakai)})</span><span>−Rp${fmt(d.poin_potongan)}</span></div>` : ''}
      <div class="row"><b>Total</b><b>Rp${fmt(d.total)}</b></div>
      <div class="row"><span>Metode</span><span>${esc(d.metode)}</span></div>
      <div class="row"><span>Bayar</span><span>Rp${fmt(d.bayar)}</span></div>
      <div class="row"><span>Kembali</span><span>Rp${fmt(d.kembali)}</span></div>
      ${d.poin_didapat ? `<div class="row"><span>Poin didapat</span><span>+${fmt(d.poin_didapat)}</span></div>` : ''}
      <div class="row-end" style="margin-top:12px">
        ${bisaVoid ? `<button class="btn" style="color:var(--bad)" onclick="formVoid('${esc(d.no_struk)}')">Void</button>` : ''}
        <button class="btn" onclick="closeModal()">Tutup</button>
        <button class="btn pri" onclick="window.print()">${svg(IKON_STRUK, 16)} Cetak ulang</button>
      </div>
    </div>`);
  } catch (e) { toast(e.message); }
}

function formVoid(no) {
  openModal(`<h3 style="margin:0 0 10px">Void transaksi ${esc(no)}?</h3>
    <p class="muted small" style="margin:0 0 12px">Stok dan poin pelanggan dikembalikan. Transaksi tetap tersimpan di riwayat dengan status void. Selisih kas shift tidak diubah, dan perlu dicek manual.</p>
    <label class="f">Alasan (wajib)<input id="vAlasan" placeholder="Contoh: salah scan qty, pembeli batal"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="bukaDetailTransaksi('${esc(no)}')">Batal</button>
      <button class="btn pri" style="background:var(--bad);border-color:var(--bad)" onclick="voidUI('${esc(no)}')">Void transaksi</button>
    </div>`);
}

async function voidUI(no) {
  const alasan = $('#vAlasan').value.trim();
  if (!alasan) return toast('Alasan wajib diisi.');
  try {
    await api('voidTransaksi', no, alasan);
    closeModal();
    toast('Transaksi di-void.');
    muatRiwayat();
  } catch (e) { toast(e.message); }
}

async function halRingkasanPemilik() {
  const hari = hariIni();
  $('#sub').textContent = 'Ringkasan agregat penjualan';
  $('#view').innerHTML = `
    <section class="card row-wrap">
      <label class="f">Dari<input type="date" id="rDari" value="${hari.slice(0, 8)}01"></label>
      <label class="f">Sampai<input type="date" id="rSampai" value="${hari}"></label>
      <button class="btn pri" onclick="muatRingkasan()">Tampilkan</button>
    </section>
    <div id="isiRingkasan"></div>`;
  muatRingkasan();
}

async function muatRingkasan() {
  try {
    const d = await api('getRingkasanPenjualan', $('#rDari').value, $('#rSampai').value);
    const metode = Object.entries(d.metode);
    $('#isiRingkasan').innerHTML = `
      <div class="grid4" style="margin-top:16px">
        ${kpi('Omzet (setelah diskon)', 'Rp' + fmt(d.omzet))}
        ${kpi('Jumlah transaksi', fmt(d.jumlah_transaksi))}
        ${kpi('Jumlah void', `<span class="bad">${fmt(d.jumlah_void)}</span>`)}
        ${kpi('Nilai void', 'Rp' + fmt(d.nilai_void))}
      </div>
      <div class="card" style="margin-top:16px"><b>Per metode bayar</b>
        ${metode.length ? metode.map(([m, v]) => `<div class="row" style="padding:6px 0"><span>${esc(m)} (${fmt(v.jumlah)} transaksi)</span><span>Rp${fmt(v.total)}</span></div>`).join('')
          : '<p class="muted">Tidak ada transaksi pada periode ini.</p>'}
      </div>`;
  } catch (e) { toast(e.message); }
}
/* ---------- promo & diskon ---------- */
const PILL_PROMO = { aktif: 'p-ok', terjadwal: 'p-info', berakhir: 'p-mute', nonaktif: 'p-warn' };
const LABEL_PROMO = { aktif: 'Aktif', terjadwal: 'Terjadwal', berakhir: 'Berakhir', nonaktif: 'Nonaktif' };

async function halPromo() {
  PROMO_LIST = await api('listPromo');
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formPromo(null)">${svg(IKON_TAMBAH)} Buat Promo</button>`;
  $('#view').innerHTML = `
    <section class="card row-wrap" style="justify-content:space-between">
      <div class="row-wrap">
        <span style="color:var(--accent-text)">${svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>', 20)}</span>
        <span>Batas diskon manual kasir: <b>${TOKO.diskon_maks}%</b> (di atas batas wajib persetujuan supervisor). Promo berlaku otomatis lewat kode di kasir.</span>
      </div>
    </section>
    <section class="card flush">
      <div class="table-wrap"><table>
        <thead><tr><th>Kode</th><th>Nama Promo</th><th>Potongan</th><th>Cakupan</th><th class="r">Min. Belanja</th><th>Periode</th><th>Status</th><th></th></tr></thead>
        <tbody>${PROMO_LIST.length ? PROMO_LIST.map(p => `<tr>
          <td class="mono" style="color:var(--accent-text)">${esc(p.kode)}</td>
          <td class="fw">${esc(p.nama)}</td>
          <td>${p.jenis === 'persen' ? fmtQty(p.nilai) + '%' : 'Rp' + fmt(p.nilai)}</td>
          <td>${p.cakupan === 'struk' ? 'Struk' : (p.cakupan === 'produk' ? 'Produk: ' : 'Kategori: ') + esc(p.target_nama)}</td>
          <td class="r">Rp${fmt(p.min_belanja)}</td>
          <td class="small">${tglTampil(p.mulai)} – ${tglTampil(p.selesai)}</td>
          <td><span class="pill ${PILL_PROMO[p.status_tampil]}">${LABEL_PROMO[p.status_tampil]}</span></td>
          <td class="r"><button class="btn sm" onclick="formPromoById('${esc(p.id_promo)}')">Ubah</button></td>
        </tr>`).join('') : '<tr><td colspan="8" class="muted">Belum ada promo.</td></tr>'}</tbody>
      </table></div>
    </section>`;
}

function formPromoById(id) { formPromo(PROMO_LIST.find(p => p.id_promo === id) || null); }

async function formPromo(p) {
  p = p || {};
  PROMO_EDIT = p;
  const [produk, kategori] = await Promise.all([api('listProduk'), api('listKategori')]);
  PROMO_OPSI = { produk: produk.filter(x => x.status === 'aktif'), kategori: kategori.filter(k => k.status === 'aktif') };
  openModal(`<h3 style="margin:0 0 14px">${p.id_promo ? 'Ubah promo' : 'Promo baru'}</h3>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <label class="f">Kode promo<input id="pKode" class="mono" value="${esc(p.kode || '')}" style="text-transform:uppercase"></label>
      <label class="f">Nama promo<input id="pNama" value="${esc(p.nama || '')}"></label>
      <label class="f">Jenis potongan<select id="pJenis"><option value="persen">Persen (%)</option><option value="nominal">Nominal (Rp)</option></select></label>
      <label class="f">Nilai<input id="pNilai" inputmode="decimal" value="${p.nilai ? esc(String(p.nilai)) : ''}"></label>
      <label class="f">Cakupan<select id="pCakupan" onchange="opsiTarget()"><option value="struk">Struk</option><option value="produk">Produk</option><option value="kategori">Kategori</option></select></label>
      <label class="f">Sasaran<select id="pTarget"></select></label>
      <label class="f">Minimal belanja (Rp)<input id="pMin" inputmode="numeric" oninput="rp(this)" value="${p.min_belanja ? fmt(p.min_belanja) : ''}"></label>
      <label class="f">Status<select id="pStatus"><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select></label>
      <label class="f">Mulai<input id="pMulai" type="date" value="${p.mulai || hariIni()}"></label>
      <label class="f">Selesai<input id="pSelesai" type="date" value="${p.selesai || ''}"></label>
    </div>
    <div class="muted small" style="margin-top:10px">Promo nonaktif tidak bisa dipakai kasir. Periode menentukan kapan promo aktif otomatis.</div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanPromoUI('${esc(p.id_promo || '')}')">Simpan</button>
    </div>`);
  $('#pJenis').value = p.jenis || 'persen';
  $('#pCakupan').value = p.cakupan || 'struk';
  $('#pStatus').value = p.status || 'aktif';
  opsiTarget();
}

function opsiTarget() {
  const cakupan = $('#pCakupan').value;
  const sel = $('#pTarget');
  sel.disabled = cakupan === 'struk';
  if (cakupan === 'produk') {
    sel.innerHTML = '<option value="">Pilih produk</option>' + PROMO_OPSI.produk.map(x => `<option value="${esc(x.id_produk)}">${esc(x.nama)}</option>`).join('');
  } else if (cakupan === 'kategori') {
    sel.innerHTML = '<option value="">Pilih kategori</option>' + PROMO_OPSI.kategori.map(x => `<option value="${esc(x.nama)}">${esc(x.nama)}</option>`).join('');
  } else {
    sel.innerHTML = '<option value="">(seluruh struk)</option>';
  }
  if (PROMO_EDIT && PROMO_EDIT.target && cakupan === PROMO_EDIT.cakupan) {
    sel.value = cakupan === 'produk' ? PROMO_EDIT.target : PROMO_EDIT.target;
  }
}

async function simpanPromoUI(id) {
  try {
    await api('simpanPromo', {
      id_promo: id,
      kode: $('#pKode').value,
      nama: $('#pNama').value,
      jenis: $('#pJenis').value,
      nilai: dec($('#pNilai').value),
      cakupan: $('#pCakupan').value,
      target: $('#pTarget').value,
      min_belanja: num($('#pMin').value),
      status: $('#pStatus').value,
      mulai: $('#pMulai').value,
      selesai: $('#pSelesai').value
    });
    closeModal();
    toast('Promo disimpan.');
    halPromo();
  } catch (e) { toast(e.message); }
}

/* ---------- supplier ---------- */
let SUPPLIER = [];
async function halSupplier() {
  SUPPLIER = await api('listSupplier');
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formSupplier(null)">+ Tambah supplier</button>`;
  $('#view').innerHTML = `<div class="card" style="overflow:auto"><table>
    <thead><tr><th>Nama</th><th>Kontak</th><th>Alamat</th><th>Status</th><th></th></tr></thead>
    <tbody>${SUPPLIER.length ? SUPPLIER.map(s => `<tr>
      <td><b>${esc(s.nama)}</b></td>
      <td class="mono muted">${esc(s.kontak) || '-'}</td>
      <td class="muted">${esc(s.alamat) || '-'}</td>
      <td><span class="pill ${s.status === 'aktif' ? 'p-ok' : 'p-mute'}">${esc(s.status)}</span></td>
      <td class="r"><button class="btn sm" onclick="formSupplierById('${s.id_supplier}')">Ubah</button></td></tr>`).join('')
      : '<tr><td colspan="5" class="muted">Belum ada supplier.</td></tr>'}</tbody></table></div>`;
}

function formSupplierById(id) { formSupplier(SUPPLIER.find(s => s.id_supplier === id) || null); }

function formSupplier(s) {
  s = s || {};
  openModal(`<h3 style="margin:0 0 14px">${s.id_supplier ? 'Ubah supplier' : 'Supplier baru'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama supplier<input id="sNama" value="${esc(s.nama || '')}"></label>
      <label class="f">Kontak (nomor HP atau telepon)<input id="sKontak" class="mono" inputmode="tel" value="${esc(s.kontak || '')}"></label>
      <label class="f">Alamat<input id="sAlamat" value="${esc(s.alamat || '')}"></label>
      <label class="f">Status<select id="sStatus">${['aktif','nonaktif'].map(x => `<option ${(s.status || 'aktif') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <div class="muted" style="font-size:12px">Supplier nonaktif tidak bisa dipilih di faktur baru, tetapi riwayat pembelian tetap tersimpan.</div>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanSupplierUI('${s.id_supplier || ''}')">Simpan</button></div>`);
}

async function simpanSupplierUI(id) {
  try {
    await api('simpanSupplier', { id_supplier: id, nama: $('#sNama').value, kontak: $('#sKontak').value,
      alamat: $('#sAlamat').value, status: $('#sStatus').value });
    closeModal();
    toast('Supplier disimpan.');
    halSupplier();
  } catch (e) { toast(e.message); }
}

/* ---------- pelanggan ---------- */
let PELANGGAN = [], _cariPel;
async function halPelanggan() {
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formPelanggan(null)">+ Tambah pelanggan</button>`;
  $('#view').innerHTML = `<div class="card">
    <input id="cariPel" placeholder="Cari nama atau nomor HP" style="max-width:360px;margin-bottom:12px" oninput="clearTimeout(_cariPel);_cariPel=setTimeout(cariPelangganList,300)">
    <div style="overflow:auto"><table id="tblPel"></table></div></div>`;
  await cariPelangganList();
}

async function cariPelangganList() {
  PELANGGAN = await api('listPelanggan', $('#cariPel').value.trim());
  const bisaUbah = ME.role === 'admin';
  $('#tblPel').innerHTML = `<thead><tr><th>Nama</th><th>No. HP</th><th class="r">Poin</th><th class="r">Total belanja</th><th>Terakhir belanja</th><th></th></tr></thead>
    <tbody>${PELANGGAN.length ? PELANGGAN.map(p => `<tr>
      <td><b>${esc(p.nama)}</b></td>
      <td class="mono">${esc(p.no_hp) || '-'}</td>
      <td class="r">${fmt(p.poin)}</td>
      <td class="r">Rp${fmt(p.total_belanja)}</td>
      <td>${tglTampil(p.terakhir_belanja)}</td>
      <td class="r">${bisaUbah ? `<button class="btn sm" onclick="formPelangganById('${p.id_pelanggan}')">Ubah</button>` : ''}</td></tr>`).join('')
      : '<tr><td colspan="6" class="muted">Belum ada pelanggan.</td></tr>'}</tbody>`;
}

function formPelangganById(id) { formPelanggan(PELANGGAN.find(p => p.id_pelanggan === id) || null); }

function formPelanggan(p) {
  p = p || {};
  openModal(`<h3 style="margin:0 0 14px">${p.id_pelanggan ? 'Ubah pelanggan' : 'Pelanggan baru'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama<input id="pNama" value="${esc(p.nama || '')}"></label>
      <label class="f">Nomor HP<input id="pHp" class="mono" inputmode="tel" value="${esc(p.no_hp || '')}"></label>
      ${p.id_pelanggan ? '<div class="muted" style="font-size:12px">Poin tidak bisa diubah dari sini. Poin berubah otomatis saat transaksi.</div>' : ''}
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanPelangganUI('${p.id_pelanggan || ''}')">Simpan</button></div>`);
}

async function simpanPelangganUI(id) {
  try {
    await api('simpanPelanggan', { id_pelanggan: id, nama: $('#pNama').value, no_hp: $('#pHp').value });
    closeModal();
    toast('Pelanggan disimpan.');
    cariPelangganList();
  } catch (e) { toast(e.message); }
}

/* ---------- laporan ---------- */
async function halLaporan() {
  $('#view').innerHTML = `
    <div style="display:flex;gap:6px"><button class="btn sm pri" id="tabStok" onclick="tabLaporan('stok')">Stok</button>
      <button class="btn sm" id="tabLaba" onclick="tabLaporan('laba')">Laba rugi</button></div>
    <div id="isiLaporan"></div>`;
  tabLaporan('stok');
}

async function tabLaporan(t) {
  $('#tabStok').classList.toggle('pri', t === 'stok');
  $('#tabLaba').classList.toggle('pri', t === 'laba');
  if (t === 'stok') return laporanStok();
  return laporanLaba(hariIni().slice(0, 8) + '01', hariIni());
}

async function laporanStok() {
  const d = await api('getLaporanBarang');
  $('#isiLaporan').innerHTML = `
    <div class="grid4" style="margin-top:14px">
      ${kpi('Nilai persediaan', 'Rp' + fmt(d.nilai_persediaan))}
      ${kpi('Produk stok menipis', fmt(d.menipis))}
      ${kpi('Batch ≤ 14 hari', fmt(d.batch_dekat.length))}
      ${kpi('Jumlah produk', fmt(d.produk.length))}
    </div>
    <div class="grid2" style="margin-top:16px">
      <div class="card" style="overflow:auto"><b>Stok terkini</b>
        <table style="margin-top:8px"><thead><tr><th>Produk</th><th class="r">Stok</th><th class="r">Minimum</th><th class="r">Nilai modal</th></tr></thead>
        <tbody>${d.produk.map(p => `<tr><td>${esc(p.nama)}${p.menipis ? ' <span class="pill p-bad">Menipis</span>' : ''}</td>
          <td class="r">${fmtQty(p.stok)}</td><td class="r">${fmtQty(p.stok_minimum)}</td><td class="r">${fmt(p.nilai)}</td></tr>`).join('')}</tbody></table></div>
      <div class="card"><b>Batch mendekati kedaluwarsa</b>
        ${d.batch_dekat.length ? d.batch_dekat.map(b => `<div class="row" style="padding:6px 0"><span>${esc(b.produk)}<div class="muted small">${tglTampil(b.tanggal_kedaluwarsa)} · ${fmtQty(b.qty)} unit</div></span>
          <span class="pill ${b.sisa_hari < 0 ? 'p-bad' : b.sisa_hari <= d.peringatan_hari ? 'p-warn' : 'p-mute'}">${b.sisa_hari < 0 ? 'Lewat' : b.sisa_hari + ' hari'}</span></div>`).join('')
          : '<p class="muted">Tidak ada batch yang mendekati kedaluwarsa.</p>'}
      </div>
    </div>`;
}

async function laporanLaba(dari, sampai) {
  $('#isiLaporan').innerHTML = `
    <div class="card" style="margin-top:14px;display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap">
      <label class="f">Dari<input type="date" id="dari" value="${dari}"></label>
      <label class="f">Sampai<input type="date" id="sampai" value="${sampai}"></label>
      <button class="btn pri" onclick="tampilkanLaba()">Tampilkan</button></div>
    <div id="hasilLaba"></div>`;
  tampilkanLaba(dari, sampai);
}

async function tampilkanLaba(dari, sampai) {
  dari = dari || $('#dari').value; sampai = sampai || $('#sampai').value;
  const d = await api('getLabaRugi', dari, sampai);
  $('#hasilLaba').innerHTML = `<div class="grid2" style="margin-top:16px">
    <div class="card"><b>Ringkasan ${tglTampil(d.dari)} s.d. ${tglTampil(d.sampai)}</b>
      <div class="row" style="padding:6px 0"><span>Omzet setelah diskon</span><span>Rp${fmt(d.omzet)}</span></div>
      <div class="row muted" style="padding:6px 0"><span>HPP</span><span>−Rp${fmt(d.hpp)}</span></div>
      <div class="row" style="padding:6px 0"><b>Laba kotor</b><b>Rp${fmt(d.laba_kotor)}</b></div>
      <div class="row muted" style="padding:6px 0"><span>Biaya operasional</span><span>−Rp${fmt(d.operasional)}</span></div>
      <div class="row bad" style="padding:6px 0"><span>Kerugian barang kedaluwarsa</span><span>−Rp${fmt(d.kerugian_barang)}</span></div>
      <div class="row" style="background:var(--accent-soft);border-radius:12px;padding:14px;margin-top:10px">
        <b>Laba bersih</b><span class="total" style="font-size:26px">Rp${fmt(d.laba_bersih)}</span></div>
    </div>
    <div class="card"><b>Info</b><p class="muted">${fmt(d.jumlah_transaksi)} transaksi selesai pada periode ini. Kerugian barang dihitung dari mutasi rusak dan kedaluwarsa.</p></div>
  </div>`;
}
/* ---------- kelola user (admin) ---------- */
let DAFTAR_USER = [], FOTO_USER_ID = null;
const ROLE_OPSI = ['admin', 'kasir', 'supervisor', 'pemilik'];

async function halUsers() {
  DAFTAR_USER = await api('listUsers');
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formUser(null)">+ Tambah user</button>`;
  $('#view').innerHTML = `<div class="card flush"><div class="table-wrap"><table id="tblUser"></table></div></div>`;
  gambarUser();
}

function avatarUser(u) {
  return u.foto_url
    ? `<img src="${esc(u.foto_url)}" alt="" style="width:32px;height:32px;border-radius:50%;object-fit:cover">`
    : `<span class="av" style="width:32px;height:32px;font-size:11px;cursor:default">${esc(inisial(u.nama))}</span>`;
}

function gambarUser() {
  const pill = s => `<span class="pill ${s === 'aktif' ? 'p-ok' : 'p-mute'}">${s === 'aktif' ? 'Aktif' : 'Nonaktif'}</span>`;
  $('#tblUser').innerHTML = `<thead><tr>
      <th>User</th><th>Username</th><th>Role</th><th>Status</th><th>Dibuat</th><th></th></tr></thead>
    <tbody>${DAFTAR_USER.map(u => {
      const diriSendiri = u.id_user === PROFIL.id_user;
      return `<tr>
        <td><div class="row-wrap" style="gap:10px">${avatarUser(u)}<div>
          <div class="fw">${esc(u.nama)}${diriSendiri ? ' <span class="muted small">(Anda)</span>' : ''}</div>
          ${u.wajib_ganti ? '<div class="small" style="color:var(--warn)">Password sementara</div>' : ''}
        </div></div></td>
        <td class="mono">${esc(u.username)}</td>
        <td>${esc(ROLE[u.role] || u.role)}</td>
        <td>${pill(u.status)}</td>
        <td class="small muted">${tglTampil(String(u.dibuat_pada).slice(0, 10))}</td>
        <td class="r" style="white-space:nowrap">
          <button class="btn sm" onclick="formUserById('${u.id_user}')">Ubah</button>
          ${diriSendiri ? '' : `<button class="btn sm" onclick="resetPasswordUI('${u.id_user}')">Reset password</button>`}
          <button class="btn sm" onclick="fotoUserUI('${u.id_user}')">Foto</button>
          ${diriSendiri ? '' : `<button class="btn sm" style="color:${u.status === 'aktif' ? 'var(--bad)' : 'var(--ok)'}" onclick="konfirmasiStatusUser('${u.id_user}')">${u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button>`}
        </td>
      </tr>`;
    }).join('')}</tbody>`;
}

function formUserById(id) { formUser(DAFTAR_USER.find(u => u.id_user === id) || null); }

function formUser(u) {
  u = u || {};
  const baru = !u.id_user;
  openModal(`<h3 style="margin:0 0 14px">${baru ? 'User baru' : 'Ubah user'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama<input id="uNama" value="${esc(u.nama || '')}"></label>
      <label class="f">Username (huruf kecil, angka, titik, garis bawah)<input id="uUsername" class="mono" value="${esc(u.username || '')}"></label>
      <label class="f">Role<select id="uRole">${ROLE_OPSI.map(r => `<option value="${r}" ${(u.role || 'kasir') === r ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label>
      ${baru ? `<label class="f">Password sementara (minimal 6 karakter)<input id="uPassword" type="text" autocomplete="off"></label>
        <div class="muted small">User wajib mengganti password ini saat pertama masuk.</div>` : ''}
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanUserUI('${u.id_user || ''}')">Simpan</button>
    </div>`);
}

async function simpanUserUI(id) {
  try {
    await api('simpanUser', {
      id_user: id, nama: $('#uNama').value, username: $('#uUsername').value, role: $('#uRole').value,
      password: $('#uPassword') ? $('#uPassword').value : ''
    });
    closeModal();
    toast('User disimpan.');
    halUsers();
  } catch (e) { toast(e.message); }
}

function resetPasswordUI(id) {
  const u = DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  openModal(`<h3 style="margin:0 0 10px">Reset password ${esc(u.nama)}</h3>
    <p class="muted small" style="margin:0 0 12px">Password lama tidak bisa dilihat lagi. Beri password sementara dan sampaikan ke user. Sesi user yang sedang aktif langsung dihentikan.</p>
    <label class="f">Password sementara (minimal 6 karakter)<input id="rpBaru" type="text" autocomplete="off"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="resetPasswordSimpan('${id}')">Reset</button>
    </div>`);
}

async function resetPasswordSimpan(id) {
  try {
    await api('resetPasswordUser', id, $('#rpBaru').value);
    closeModal();
    toast('Password sementara disimpan.');
    halUsers();
  } catch (e) { toast(e.message); }
}

function konfirmasiStatusUser(id) {
  const u = DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  const aktifkan = u.status !== 'aktif';
  openModal(`<h3 style="margin:0 0 10px">${aktifkan ? 'Aktifkan' : 'Nonaktifkan'} user?</h3>
    <p>${esc(u.nama)} (${esc(u.username)}) ${aktifkan
      ? 'akan bisa masuk lagi.'
      : 'tidak bisa masuk lagi. Sesi yang sedang berjalan langsung dihentikan. Riwayat transaksinya tetap tersimpan.'}</p>
    <div class="row-end" style="margin-top:14px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" style="${aktifkan ? '' : 'background:var(--bad);border-color:var(--bad)'}"
        onclick="ubahStatusUI('${id}','${aktifkan ? 'aktif' : 'nonaktif'}')">${aktifkan ? 'Aktifkan' : 'Nonaktifkan'}</button>
    </div>`);
}

async function ubahStatusUI(id, status) {
  try {
    await api('ubahStatusUser', id, status);
    closeModal();
    toast('Status user diubah.');
    halUsers();
  } catch (e) { toast(e.message); }
}

function fotoUserUI(id) {
  const u = DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  FOTO_BARU = null;
  FOTO_USER_ID = id;
  openModal(`<h3 style="margin:0 0 14px">Foto ${esc(u.nama)}</h3>
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px">
      <div id="fotoPratinjau" class="av" style="width:72px;height:72px;font-size:22px;cursor:default">${u.foto_url
        ? `<img src="${esc(u.foto_url)}" alt="">` : esc(inisial(u.nama))}</div>
      <div class="muted small">${esc(ROLE[u.role] || u.role)} · ${esc(u.username)}</div>
    </div>
    <label class="f">Pilih foto (PNG atau JPG, maksimal 500 KB)<input type="file" accept="image/png,image/jpeg" onchange="pilihBerkas(this,'foto')"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanFotoUserUI()">Simpan foto</button>
    </div>`);
}

async function simpanFotoUserUI() {
  if (!FOTO_BARU) return toast('Pilih foto dulu.');
  try {
    const url = await api('uploadFotoProfil', FOTO_BARU.base64, FOTO_BARU.mime, FOTO_USER_ID);
    // Jika yang diganti fotonya sendiri, avatar di sidebar ikut diperbarui
    if (FOTO_USER_ID === PROFIL.id_user) {
      PROFIL.foto_url = url;
      terapkanAvatar();
    }
    FOTO_BARU = null;
    closeModal();
    toast('Foto diperbarui.');
    halUsers();
  } catch (e) { toast(e.message); }
}

/* ---------- pengaturan ---------- */
function halPengaturan() {
  LOGO_BARU = null;
  const inisialToko = esc(TOKO.nama_toko.charAt(0).toUpperCase());

  $('#view').innerHTML = `
    <div class="set-grid">

      <section class="set-card">
        <div class="set-head">
          <h3>Identitas toko</h3>
          <p>Nama dan logo tampil di sidebar, halaman login, dan struk.</p>
        </div>
        <div class="set-body">
          <label class="f">Nama toko<input id="namaInput" value="${esc(TOKO.nama_toko)}"></label>
          <div class="col" style="gap:8px">
            <span class="set-label">Logo</span>
            <div class="logo-box">
              <div class="pratinjau" id="logoPratinjau">${TOKO.logo_url ? `<img src="${esc(TOKO.logo_url)}" alt="">` : inisialToko}</div>
              <div class="col" style="gap:6px;min-width:0;flex:1">
                <input type="file" accept="image/png,image/jpeg" onchange="pilihBerkas(this,'logo')">
                <span class="hint">PNG atau JPG, maksimal 500 KB. Tanpa logo, huruf awal nama toko dipakai.</span>
              </div>
            </div>
          </div>
        </div>
        <div class="set-foot"><button class="btn pri" onclick="simpanIdentitas()">Simpan identitas</button></div>
      </section>

      <section class="set-card">
        <div class="set-head">
          <h3>Aturan transaksi</h3>
          <p>Batas diskon manual kasir dan peringatan kedaluwarsa.</p>
        </div>
        <div class="set-body">
          <label class="f">Diskon manual maksimal untuk kasir (%)
            <input id="aDiskon" inputmode="numeric" value="${TOKO.diskon_maks}">
          </label>
          <span class="hint">Diskon di atas batas ini harus disetujui supervisor.</span>
          <label class="f">Peringatan kedaluwarsa (hari sebelum tanggal)
            <input id="aPeringatan" inputmode="numeric" value="${TOKO.peringatan_hari}">
          </label>
          <span class="hint">Kasir mendapat peringatan saat sisa umur batch sama dengan atau kurang dari angka ini.</span>
        </div>
        <div class="set-foot"><button class="btn pri" onclick="simpanAturan()">Simpan aturan</button></div>
      </section>

      <section class="set-card">
        <div class="set-head">
          <h3>Tampilan kasir</h3>
          <p>Cara produk ditambahkan ke keranjang di layar kasir.</p>
        </div>
        <div class="set-body">
          <label class="f">Gaya layar kasir
            <select id="gayaKasir">
              <option value="form" ${TOKO.gaya_kasir !== 'grid' ? 'selected' : ''}>Form (scan dan pencarian)</option>
              <option value="grid" ${TOKO.gaya_kasir === 'grid' ? 'selected' : ''}>Grid (kartu produk, klik untuk tambah)</option>
            </select>
          </label>
          <span class="hint">Form cocok untuk kasir yang memakai scanner barcode. Grid cocok untuk toko tanpa scanner.</span>
        </div>
        <div class="set-foot"><button class="btn pri" onclick="simpanGayaKasir()">Simpan tampilan</button></div>
      </section>

      <section class="set-card">
        <div class="set-head">
          <h3>Poin pelanggan</h3>
          <p>Aturan perolehan dan penukaran poin saat transaksi.</p>
        </div>
        <div class="set-body">
          <label class="f">Belanja untuk 1 poin (Rp)
            <input id="aPoinRp" inputmode="numeric" value="${fmt(TOKO.poin_per_rupiah)}" oninput="rp(this)">
          </label>
          <label class="f">Minimal poin untuk ditukar
            <input id="aPoinMin" inputmode="numeric" value="${fmt(TOKO.poin_minimal)}" oninput="rp(this)">
          </label>
          <label class="f">Nilai 1 poin saat ditukar (Rp)
            <input id="aPoinNilai" inputmode="numeric" value="${fmt(TOKO.nilai_poin)}" oninput="rp(this)">
          </label>
          <span class="hint">Contoh: belanja Rp10.000 = 1 poin. Dengan nilai Rp100 per poin, 100 poin = potongan Rp10.000.</span>
        </div>
        <div class="set-foot"><button class="btn pri" onclick="simpanPoin()">Simpan poin</button></div>
      </section>

    </div>`;
}
async function simpanGayaKasir() {
  try {
    TOKO = await api('simpanPengaturan', { gaya_kasir: $('#gayaKasir').value });
    toast('Tampilan kasir disimpan.');
    halPengaturan();
  } catch (e) { toast(e.message); }
}

async function simpanAturan() {
  try {
    TOKO = await api('simpanPengaturan', {
      diskon_kasir_maks_persen: num($('#aDiskon').value),
      peringatan_kedaluwarsa_hari: num($('#aPeringatan').value)
    });
    toast('Aturan transaksi disimpan.');
    halPengaturan();
  } catch (e) { toast(e.message); }
}

async function simpanPoin() {
  try {
    TOKO = await api('simpanPengaturan', {
      poin_per_rupiah: num($('#aPoinRp').value),
      poin_minimal_tukar: num($('#aPoinMin').value),
      nilai_rupiah_per_poin: num($('#aPoinNilai').value)
    });
    toast('Pengaturan poin disimpan.');
    halPengaturan();
  } catch (e) { toast(e.message); }
}

/* ---------- ganti password (modal) ---------- */
const IKON_MATA = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
const IKON_MATA_TUTUP = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';

// Dipakai dari sidebar (paksa = false), dan saat password masih sementara (paksa = true).
function bukaGantiPassword(paksa) {
  const kolom = (label, id, autocomplete) => `
    <label class="f">${label}
      <span class="input-wrap">
        <input id="${id}" type="password" autocomplete="${autocomplete}">
        <button type="button" class="eye" onclick="lihatSandi('${id}', this)" aria-label="Tampilkan password" title="Tampilkan password">${svg(IKON_MATA, 18)}</button>
      </span>
    </label>`;

  openModal(`
    <h3 style="margin:0 0 4px">${paksa ? 'Ganti password sementara' : 'Ganti password'}</h3>
    <p class="muted small" style="margin:0 0 16px">${paksa
      ? 'Password Anda masih password sementara. Masukkan password tersebut, lalu buat password baru untuk melanjutkan.'
      : 'Masukkan password lama untuk konfirmasi, lalu buat password baru.'}</p>
    <div style="display:grid;gap:14px" onkeydown="if(event.key==='Enter')simpanGantiPassword(${paksa})">
      ${kolom(paksa ? 'Password sementara' : 'Password lama', 'gpLama', 'current-password')}
      ${kolom('Password baru (minimal 6 karakter)', 'gpBaru', 'new-password')}
    </div>
    <div class="row-end" style="margin-top:18px">
      ${paksa ? '' : '<button class="btn" onclick="closeModal()">Batal</button>'}
      <button class="btn pri" onclick="simpanGantiPassword(${paksa})">Simpan password</button>
    </div>`);

  $('#gpLama').focus();
}

// Mengganti tipe input antara password dan teks, lalu mengganti ikon tombolnya
function lihatSandi(id, tombol) {
  const input = document.getElementById(id);
  const tampil = input.type === 'password';
  input.type = tampil ? 'text' : 'password';
  const label = tampil ? 'Sembunyikan password' : 'Tampilkan password';
  tombol.setAttribute('aria-label', label);
  tombol.title = label;
  tombol.innerHTML = svg(tampil ? IKON_MATA_TUTUP : IKON_MATA, 18);
  input.focus();
}

async function simpanGantiPassword(paksa) {
  const lama = $('#gpLama').value;
  const baru = $('#gpBaru').value;

  if (!lama) return toast(paksa ? 'Password sementara wajib diisi.' : 'Password lama wajib diisi.');
  if (baru.length < 6) return toast('Password baru minimal 6 karakter.');
  if (baru === lama) return toast('Password baru harus berbeda dari password lama.');

  try {
    await api('gantiPassword', lama, baru);
    closeModal();
    toast('Password berhasil diganti.');
    if (paksa) await mulai({ transisiWelcome: true });
  } catch (e) { toast(e.message); }
}

function logoHtml(t) {
  return t.logo_url ? `<img src="${esc(t.logo_url)}" alt="">` : esc(t.nama_toko.charAt(0).toUpperCase());
}

// Dipakai di sidebar dan halaman login
function terapkanIdentitas(t) {
  $('#namaToko').textContent = t.nama_toko;
  $('#logoToko').innerHTML = logoHtml(t);
  $('#namaLogin').textContent = t.nama_toko;
  $('#logoLogin').innerHTML = logoHtml(t);
}

function terapkanAvatar() {
  $('#avatar').innerHTML = PROFIL.foto_url
    ? `<img src="${esc(PROFIL.foto_url)}" alt="">`
    : esc(inisial(PROFIL.nama));
}

function toggleUserMenu() {
  const menu = $('#userMenu');
  const terbuka = menu.classList.toggle('open');
  $('#userDropdown').hidden = !terbuka;
  $('.user-trigger').setAttribute('aria-expanded', String(terbuka));
}

function tutupUserMenu() {
  $('#userMenu').classList.remove('open');
  $('#userDropdown').hidden = true;
  $('.user-trigger').setAttribute('aria-expanded', 'false');
}

// Dipakai untuk logo (di halaman Pengaturan) dan foto profil (di modal profil)
function pilihBerkas(el, jenis) {
  const f = el.files[0];
  if (!f) return;
  if (!['image/png', 'image/jpeg'].includes(f.type)) { toast('Format harus PNG atau JPG.'); el.value = ''; return; }
  if (f.size > 500 * 1024) { toast('Ukuran gambar maksimal 500 KB.'); el.value = ''; return; }
  const r = new FileReader();
  r.onload = () => {
    const data = { base64: r.result.split(',')[1], mime: f.type };
    if (jenis === 'logo') {
      LOGO_BARU = data;
      $('#logoPratinjau').innerHTML = `<img src="${r.result}" alt="" style="max-height:64px;border-radius:8px">`;
    } else {
      FOTO_BARU = data;
      $('#fotoPratinjau').innerHTML = `<img src="${r.result}" alt="">`;
    }
  };
  r.readAsDataURL(f);
}

async function simpanIdentitas() {
  try {
    TOKO = await api('simpanPengaturan', { nama_toko: $('#namaInput').value });
    if (LOGO_BARU) {
      TOKO = await api('uploadLogo', LOGO_BARU.base64, LOGO_BARU.mime);
      LOGO_BARU = null;
    }
    terapkanIdentitas(TOKO);
    halPengaturan();
    toast('Identitas toko disimpan.');
  } catch (e) { toast(e.message); }
}

function bukaProfil() {
  FOTO_BARU = null;
  openModal(`<h3 style="margin:0 0 14px">Foto profil</h3>
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px">
      <div id="fotoPratinjau" class="av" style="width:72px;height:72px;font-size:22px">${PROFIL.foto_url
        ? `<img src="${esc(PROFIL.foto_url)}" alt="">` : esc(inisial(PROFIL.nama))}</div>
      <div><div class="fw">${esc(PROFIL.nama)}</div>
        <div class="muted small">${esc(ROLE[PROFIL.role] || PROFIL.role)} · ${esc(PROFIL.username)}</div></div>
    </div>
    <label class="f">Pilih foto (PNG atau JPG, maksimal 500 KB)<input type="file" accept="image/png,image/jpeg" onchange="pilihBerkas(this,'foto')"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanFotoUI()">Simpan foto</button>
    </div>`);
}

async function simpanFotoUI() {
  if (!FOTO_BARU) return toast('Pilih foto dulu.');
  try {
    PROFIL.foto_url = await api('uploadFotoProfil', FOTO_BARU.base64, FOTO_BARU.mime);
    FOTO_BARU = null;
    terapkanAvatar();
    closeModal();
    toast('Foto profil diperbarui.');
  } catch (e) { toast(e.message); }
}


/* ---------- tampilan: sidebar & tema ---------- */
function terapkanTampilan() {
  const gelap = localStorage.getItem('tokoku_tema') === 'gelap';
  document.documentElement.dataset.theme = gelap ? 'dark' : 'light';
  $('#lblTema').textContent = gelap ? 'Mode terang' : 'Mode gelap';
}

function sinkronkanTombolMenu(buka) {
  const tombol = $('.mobile-nav-toggle');
  if (!tombol) return;
  const label = buka ? 'Tutup menu navigasi' : 'Buka menu navigasi';
  tombol.setAttribute('aria-expanded', String(buka));
  tombol.setAttribute('aria-label', label);
  tombol.title = label;
}

function toggleMenuMobile() {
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

function tutupMenuMobile() {
  $('#app').classList.remove('mobile-nav-open');
  $('.mobile-nav-overlay').hidden = true;
  const sidebarTampil = window.matchMedia('(max-width:900px)').matches
    ? false
    : !$('#app').classList.contains('sidebar-hidden');
  sinkronkanTombolMenu(sidebarTampil);
}

function toggleTema() {
  const gelapSekarang = document.documentElement.dataset.theme === 'dark';
  localStorage.setItem('tokoku_tema', gelapSekarang ? 'terang' : 'gelap');
  terapkanTampilan();
}
function togglePasswordLogin() {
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
/* ---------- start ---------- */

// HTML legacy handlers still resolve through window while pages move to modules.
Object.assign(window, {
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
  gantiTabMutasi,
  gantiTabProduk,
  go,
  hapusBaris,
  hapusItem,
  hapusKategoriUI,
  hitungBeli,
  hitungKasir,
  hitungSelisihOpname,
  keluar,
  kembaliOpname,
  klikGrid,
  konfirmasiHapusKategori,
  konfirmasiStatusUser,
  kosongkanKeranjang,
  lanjutDraft,
  lepasPromo,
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
  setMetode,
  setujuiOpnameUI,
  simpanAturan,
  simpanBeliUI,
  simpanDraftUI,
  simpanFisikOpnameUI,
  simpanFotoUI,
  simpanFotoUserUI,
  simpanGantiPassword,
  simpanGayaKasir,
  simpanIdentitas,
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
  tampilkanLaba,
  terapkanPromo,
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
  ubahStatusUI,
  voidUI
});

window.addEventListener('DOMContentLoaded', () => {
  terapkanTampilan();
  sinkronkanTombolMenu(!window.matchMedia('(max-width:900px)').matches);
  window.addEventListener('resize', () => {
    const modeMobile = window.matchMedia('(max-width:900px)').matches;
    if (modeMobile) {
      $('#app').classList.remove('sidebar-hidden');
      $('#app').classList.remove('mobile-nav-open');
      $('.mobile-nav-overlay').hidden = true;
      sinkronkanTombolMenu(false);
    } else {
      $('#app').classList.remove('mobile-nav-open');
      $('.mobile-nav-overlay').hidden = true;
      sinkronkanTombolMenu(!$('#app').classList.contains('sidebar-hidden'));
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      tutupMenuMobile();
      tutupUserMenu();
    }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#userMenu')) tutupUserMenu();
  });
  call('getIdentitasPublik').then(terapkanIdentitas).catch(() => {});
  $('#p').addEventListener('keydown', e => { if (e.key === 'Enter') masuk(); });
  $('#u').addEventListener('keydown', e => { if (e.key === 'Enter') $('#p').focus(); });
  if (ME) mulai();
  else $('#login').classList.remove('hidden');
});
