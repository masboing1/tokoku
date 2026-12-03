import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';

let cart = [];
let pelangganKasir = null;
let hitungPembayaran = {};
let shiftAktif = null;
let metodePembayaran = 'Tunai';
let permintaanPembayaran = null;
let pembayaranSedang = false;
let produkGrid = [];
let filterGridQuery = '';
let filterGridKategori = 'semua';
let promoTerpilih = null;
let promoPermintaan = 0;
let promoGagal = false;

export async function halKasir() {
  const [sh, dash, daftar] = await Promise.all([
    runtime.api('getShift'),
    runtime.api('getDashboard'),
    runtime.TOKO.gaya_kasir === 'grid' ? runtime.api('listProdukKasir') : Promise.resolve([])
  ]);
  produkGrid = daftar;
  filterGridQuery = '';
  filterGridKategori = 'semua';
  shiftAktif = sh;
  resetKasir();

  const notif = (dash.stok_menipis || 0) + (dash.batch_kedaluwarsa || 0);
  runtime.$('#sub').textContent = 'Transaksi penjualan, scan barcode, poin pelanggan, dan shift kasir';
  runtime.$('#aksi').innerHTML = `<div class="notif">
    <button class="icon-btn" aria-label="Notifikasi ${notif} peringatan" title="Peringatan stok dan kedaluwarsa" ${actionAttributes("click", [["go",["dashboard"]]])}>${runtime.svg(runtime.IKON_LONCENG)}</button>
    ${notif ? `<span class="badge-num">${notif}</span>` : ''}
  </div>`;

  if (!shiftAktif) {
    runtime.$('#view').innerHTML = `<section class="card" style="max-width:420px;display:flex;flex-direction:column;gap:12px">
      <b>Buka shift</b>
      <p class="muted" style="margin:0">Catat uang awal di laci sebelum mulai transaksi.</p>
      <label class="f">Uang awal (Rp)<input id="uangAwal" class="mono" inputmode="numeric" value="0" ${actionAttributes("input", [["rp",['@element']]])}></label>
      <div><button class="btn pri" ${actionAttributes("click", [["bukaShiftUI",[]]])}>Buka shift</button></div>
    </section>`;
    return;
  }

  runtime.$('#view').innerHTML = `
    <section class="card shift-bar">
      <div class="row-wrap">
        <span class="chip chip-ok">Shift Aktif</span>
        <p style="margin:0">Kasir: <b>${runtime.esc(runtime.ME.nama)}</b> • Buka: <b>${runtime.esc(String(shiftAktif.waktu_buka).slice(11, 16))}</b> • Uang Awal: <b>Rp${runtime.fmt(shiftAktif.uang_awal)}</b> • Perkiraan Tunai: <b>Rp${runtime.fmt(shiftAktif.uang_seharusnya)}</b></p>
      </div>
      <button class="btn" ${actionAttributes("click", [["tutupShiftUI",[]]])}>Tutup Shift</button>
    </section>

    <div class="kasir-grid">
      <div class="col">
        ${bagianProdukKasir()}
        ${runtime.TOKO.gaya_kasir === 'form' ? bagianKeranjangKasir() : ''}
      </div>

      <div class="col">
        ${runtime.TOKO.gaya_kasir === 'grid' ? bagianKeranjangKasir() : ''}
        <section class="card kasir-checkout">
          <div class="row checkout-head">
            <b>Pembayaran</b>
            <button class="link" ${actionAttributes("click", [["daftarPelangganKasir",[]]])}>+ Daftar Baru</button>
          </div>
          <div class="scan-row">
            <div class="kombo">
              <input id="hp" class="mono" inputmode="tel" autocomplete="off" placeholder="Cari nomor HP atau nama">
              <div id="dropHp" class="dropdown" hidden></div>
            </div>
            <button class="btn" ${actionAttributes("click", [["cariPelangganUI",[]]])}>Cari</button>
          </div>
          <div id="infoPelanggan"></div>
          <div class="checkout-summary">
            <div class="row"><span class="muted">Subtotal</span><b id="rSub">Rp0</b></div>
            <div class="row"><span class="muted">Diskon Promo Struk</span><span class="ok-text" id="rPromo">Rp0</span></div>
            <div class="row"><span class="muted">Tukar Poin</span><span class="ok-text" id="rPoin">Rp0</span></div>
            <div class="row total-row"><b>Total Bayar</b><span class="total" id="rTotal">Rp0</span></div>
          </div>

          <span class="muted small checkout-payment-label">Metode Pembayaran</span>
          <div class="seg" id="segMetode">
            ${['Tunai', 'QRIS', 'Transfer'].map(m => `<button type="button" data-m="${m}" ${actionAttributes("click", [["setMetode",[m]]])}>${m}</button>`).join('')}
          </div>

          <label class="f">Uang Diterima<input id="bayar" class="bayar mono" inputmode="numeric" placeholder="0" ${actionAttributes("input", [["rp",['@element']], ["hitungKasir",[]]])}></label>
          <div class="quick" id="quickBayar"></div>

          <div class="kembali">
            <div>
              <div class="fw">Kembalian</div>
              <div class="small" id="rPoinDapat"></div>
            </div>
            <span class="kembali-nilai" id="rKembali">Rp0</span>
          </div>

          <button id="btnBayar" class="btn pri big-btn" ${actionAttributes("click", [["bayarUI",[]]])}>${runtime.svg(runtime.IKON_STRUK)} Simpan &amp; Cetak Struk</button>
        </section>
      </div>
    </div>`;

  if (runtime.$('#scan')) {
    runtime.pasangKombo(runtime.$('#scan'), runtime.$('#hasilCari'), {
      cari: q => runtime.api('cariProduk', q),
      render: p => `<div class="row"><span>${runtime.esc(p.nama)}<div class="muted small"><span class="mono">${runtime.esc(p.barcode)}</span> · stok ${runtime.fmtQty(p.stok)} ${runtime.esc(p.satuan)}</div></span><b>Rp${runtime.fmt(p.harga_jual)}</b></div>`,
      kosong: q => `<div class="muted small" style="padding:10px 12px">Produk "${runtime.esc(q)}" tidak ditemukan. Coba sebagian nama atau kode TK-.</div>`,
      exact: (list, q) => list.find(p => String(p.barcode) === q),
      pilih: p => { tambahKeranjang(p); runtime.$('#scan').value = ''; runtime.$('#scan').focus(); }
    });
  }

  runtime.pasangKombo(runtime.$('#hp'), runtime.$('#dropHp'), {
    cari: q => runtime.api('listPelanggan', q).then(l => l.slice(0, 8)),
    render: p => `<div><b>${runtime.esc(p.nama)}</b><div class="muted small mono">${runtime.esc(p.no_hp)} · ${runtime.fmt(p.poin)} poin</div></div>`,
    kosong: q => `<div class="muted small" style="padding:10px 12px">Tidak ada pelanggan cocok dengan "${runtime.esc(q)}". <button class="link" ${actionAttributes("click", [["daftarPelangganKasir",[]]])}>+ Daftar baru</button></div>`,
    onInput: () => {
      if (pelangganKasir) { pelangganKasir = null; runtime.$('#infoPelanggan').innerHTML = ''; hitungKasir(); }
    },
    pilih: p => { runtime.$('#hp').value = p.no_hp; cariPelangganUI(); },
    enter: () => cariPelangganUI()
  });

  if (runtime.$('#scan')) runtime.$('#scan').focus();
  renderKeranjang();
  if (runtime.TOKO.gaya_kasir === 'grid') gambarGridProduk();
  setMetode('Tunai');
}


export function bagianProdukKasir() {
  if (runtime.TOKO.gaya_kasir === 'grid') {
    return `<section class="card">
      <div class="row"><b>Pilih produk</b><span class="muted small">Klik kartu untuk menambah ke keranjang</span></div>
      <label class="f grid-produk-search" for="cariGridProduk">Cari produk<input id="cariGridProduk" type="search" autocomplete="off" placeholder="Cari nama atau barcode" ${actionAttributes("input", [["filterGridProduk",['@element']]])}></label>
      <div id="kategoriGrid" class="grid-kategori-tabs" aria-label="Filter kategori"></div>
      <div id="jumlahGridProduk" class="muted small"></div>
      <div id="gridProduk" class="grid-produk-list gap-top"></div>
      <div id="peringatan" class="gap-top"></div>
    </section>`;
  }
  return `<section class="card">
    <label class="f" for="scan">Scan Barcode atau Cari Produk</label>
    <div class="scan-row" style="margin-top:6px">
      <div class="scan-input">${runtime.svg(runtime.IKON_SCAN, 20)}<input id="scan" autocomplete="off" placeholder="Scan barcode USB atau ketik nama / kode TK..."></div>
      <button class="btn" ${actionAttributes("click", [["toast",["Scan kamera belum tersedia. Gunakan scanner USB."]]])}>${runtime.svg(runtime.IKON_KAMERA)} Kamera</button>
    </div>
    <div id="hasilCari" class="gap-top"></div>
    <div id="peringatan" class="gap-top"></div>
  </section>`;
}

export function bagianKeranjangKasir() {
  return `<section class="card flush">
    <div class="card-h">
      <b>Keranjang Belanja (<span id="jumlahItem">0</span> item)</b>
      <button class="link danger" ${actionAttributes("click", [["kosongkanKeranjang",[]]])}>Kosongkan</button>
    </div>
    <div class="table-wrap">
      <table class="cart-table">
        <thead><tr>
          <th class="c-produk">Produk</th><th class="c-qty">Qty</th><th class="r c-subtotal">Subtotal</th><th class="c-aksi"></th>
        </tr></thead>
        <tbody id="keranjang"></tbody>
      </table>
    </div>
  </section>`;
}


export function gambarGridProduk() {
  const box = runtime.$('#gridProduk');
  if (!box) return;
  if (!produkGrid.length) { box.innerHTML = '<p class="muted">Belum ada produk aktif.</p>'; return; }

  const kategori = [...new Set(produkGrid.map(p => p.kategori || 'Tanpa kategori'))]
    .sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }));
  const filterKategori = runtime.$('#kategoriGrid');
  if (filterKategori) {
    filterKategori.innerHTML = [['semua', 'Semua', produkGrid.length], ...kategori.map(nama => [nama, nama, produkGrid.filter(p => (p.kategori || 'Tanpa kategori') === nama).length])]
      .map(([key, label, jumlah]) => `<button type="button" class="btn sm ${filterGridKategori === key ? 'pri' : ''}" ${actionAttributes("click", [["setKategoriGrid",[key]]])}>${runtime.esc(label)} <span class="grid-kategori-count">${jumlah}</span></button>`)
      .join('');
  }

  const query = filterGridQuery.trim().toLocaleLowerCase('id');
  const list = produkGrid
    .map((produk, index) => ({ produk, index }))
    .filter(({ produk }) => {
      const sesuaiKategori = filterGridKategori === 'semua'
        || (produk.kategori || 'Tanpa kategori') === filterGridKategori;
      const sesuaiQuery = query === ''
        || produk.nama.toLocaleLowerCase('id').includes(query)
        || String(produk.barcode).toLocaleLowerCase('id').includes(query);

      return sesuaiKategori && sesuaiQuery;
    })
    .sort((a, b) => a.produk.nama.localeCompare(b.produk.nama, 'id', { sensitivity: 'base' }));

  const jumlah = runtime.$('#jumlahGridProduk');
  if (jumlah) jumlah.textContent = `${list.length} produk${query ? ` cocok dengan "${filterGridQuery.trim()}"` : ''}`;
  if (!list.length) {
    box.innerHTML = '<p class="muted">Tidak ada produk yang cocok dengan pencarian atau kategori ini.</p>';

    return;
  }

  const kelompok = new Map();
  for (const item of list) {
    const namaKategori = item.produk.kategori || 'Tanpa kategori';
    if (!kelompok.has(namaKategori)) kelompok.set(namaKategori, []);
    kelompok.get(namaKategori).push(item);
  }

  box.innerHTML = [...kelompok.entries()].map(([namaKategori, produkKategori]) => `
    <section class="grid-kategori-section">
      <h3 class="grid-kategori-heading">${runtime.esc(namaKategori)} <span>${produkKategori.length} produk</span></h3>
      <div class="grid-produk">${produkKategori.map(({ produk: p, index: i }) => {
        const habis = p.stok <= 0;
        const dekat = p.ada_kedaluwarsa && p.sisa_hari !== null && p.sisa_hari >= 0 && p.sisa_hari <= runtime.TOKO.peringatan_hari;
        const keterangan = habis
          ? '<span class="bad">Habis</span>'
          : 'Stok ' + runtime.fmtQty(p.stok) + (dekat ? ' - <span style="color:var(--warn)">Kedaluwarsa ' + (p.sisa_hari === 0 ? 'hari ini' : p.sisa_hari + ' hari') + '</span>' : '');

        return `<button type="button" class="kartu-produk" ${habis ? 'disabled' : ''} ${actionAttributes("click", [["klikGrid",[i]]])}>
          <span class="kp-nama">${runtime.esc(p.nama)}</span>
          <span class="muted small">${keterangan}</span>
          <span class="kp-harga">Rp${runtime.fmt(p.harga_jual)}<span class="muted small"> / ${runtime.esc(p.satuan)}</span></span>
        </button>`;
      }).join('')}</div>
    </section>`).join('');
}

export function filterGridProduk(element) {
  filterGridQuery = element.value;
  gambarGridProduk();
}

export function setKategoriGrid(kategori) {
  filterGridKategori = kategori;
  gambarGridProduk();
}

export function klikGrid(i) {
  tambahKeranjang(produkGrid[i]);
}

export function tambahKeranjang(p) {
  if (p.ada_kedaluwarsa && p.sisa_hari !== null && p.sisa_hari < 0) {
    return runtime.toast(`${p.nama} sudah kedaluwarsa dan tidak bisa dijual.`);
  }
  if (p.stok <= 0) return runtime.toast(`Stok ${p.nama} habis.`);
  const c = cart.find(x => x.id_produk === p.id_produk);
  const baru = c ? Math.round((c.qty + runtime.stepQty(p.satuan)) * 1000) / 1000 : runtime.stepQty(p.satuan);
  if (baru > p.stok) return runtime.toast(`Stok ${p.nama} tidak cukup (sisa ${runtime.fmtQty(p.stok)} ${p.satuan}).`);
  if (c) c.qty = baru;
  else cart.push({
    id_produk: p.id_produk, nama: p.nama, barcode: p.barcode, satuan: p.satuan,
    kategori: p.kategori,
    harga_jual: p.harga_jual, stok: p.stok, sisa_hari: p.sisa_hari,
    ada_kedaluwarsa: p.ada_kedaluwarsa, qty: baru
  });
  renderKeranjang();
}

export function ubahQtyDelta(i, d) {
  const c = cart[i];
  const baru = Math.round((c.qty + d * runtime.stepQty(c.satuan)) * 1000) / 1000;
  if (baru <= 0) { cart.splice(i, 1); return renderKeranjang(); }
  if (baru > c.stok) return runtime.toast(`Stok ${c.nama} tidak cukup.`);
  c.qty = baru;
  perbaruiTampilanKeranjang();
}

export function setQtyDariInput(i, element) {
  const c = cart[i];
  const nilai = Math.round(runtime.dec(element.value) * 1000) / 1000;

  if (!nilai || nilai <= 0) {
    runtime.toast('Qty harus lebih dari 0. Gunakan tombol hapus untuk menghapus item.');
    element.value = String(c.qty);
    return;
  }
  if (nilai > c.stok) {
    runtime.toast(`Stok ${c.nama} tidak cukup (sisa ${runtime.fmtQty(c.stok)} ${c.satuan}).`);
    element.value = String(c.qty);
    return;
  }

  c.qty = nilai;
  perbaruiTampilanKeranjang();
}

// Memperbarui baris keranjang tanpa me-render ulang tabel, supaya posisi tombol tidak bergeser
function perbaruiTampilanKeranjang() {
  permintaanPembayaran = null;
  document.querySelectorAll('#keranjang input[data-qty-index]').forEach(input => {
    const c = cart[Number(input.dataset.qtyIndex)];
    if (c && document.activeElement !== input) input.value = String(c.qty);
  });
  tampilkanPromoOtomatis();  // memperbarui harga dan subtotal di tempat
  renderPeringatan();
  hitungKasir();
  perbaruiPromoOtomatis();
}

export function hapusItem(i) { cart.splice(i, 1); renderKeranjang(); }

export function kosongkanKeranjang() { cart = []; renderKeranjang(); }

export function renderKeranjang() {
  permintaanPembayaran = null;
  promoTerpilih = null;
  promoGagal = false;
  runtime.$('#jumlahItem').textContent = cart.length;
  runtime.$('#keranjang').innerHTML = cart.length ? cart.map((c, i) => `<tr>
      <td class="c-produk">
        <div class="fw">${runtime.esc(c.nama)}</div>
        <div class="ok-text small promo-produk" data-index="${i}" hidden></div>
        <div class="muted small mono">${runtime.esc(c.barcode)} · <span data-harga-produk="${i}">Rp${runtime.fmt(c.harga_jual)}</span> / ${runtime.esc(c.satuan)}</div>
      </td>
      <td class="c-qty">
        <div class="qty">
          <button type="button" ${actionAttributes("click", [["ubahQtyDelta",[i, -1]]])} aria-label="Kurangi">−</button>
          <input type="text" inputmode="decimal" class="qty-input" data-qty-index="${i}"
            value="${String(c.qty)}" aria-label="Qty ${runtime.esc(c.nama)}"
            ${actionAttributes("change", [["setQtyDariInput",[i,"@element"]]])}>
          <button type="button" ${actionAttributes("click", [["ubahQtyDelta",[i, 1]]])} aria-label="Tambah">+</button>
        </div>
      </td>
      <td class="r fw c-subtotal"><span data-subtotal-produk="${i}">Rp${runtime.fmt(Math.round(c.qty * c.harga_jual))}</span></td>
      <td class="r c-aksi"><button class="icon-btn danger" ${actionAttributes("click", [["hapusItem",[i]]])} aria-label="Hapus ${runtime.esc(c.nama)}">${runtime.svg(runtime.IKON_TONG, 16)}</button></td>
    </tr>`).join('')
    : '<tr><td colspan="4" class="muted" style="text-align:center;padding:24px">Keranjang kosong. Scan produk untuk mulai.</td></tr>';
  renderPeringatan();
  hitungKasir();
  perbaruiPromoOtomatis();
}

export function renderPeringatan() {
  const sudah = cart.filter(c => c.ada_kedaluwarsa && c.sisa_hari !== null && c.sisa_hari < 0);
  const dekat = cart.filter(c => c.ada_kedaluwarsa && c.sisa_hari !== null && c.sisa_hari >= 0 && c.sisa_hari <= runtime.TOKO.peringatan_hari);
  runtime.$('#peringatan').innerHTML =
    sudah.map(c => `<div class="alert bad-alert">${runtime.esc(c.nama)} sudah kedaluwarsa dan tidak bisa dijual. Hapus dari keranjang.</div>`).join('') +
    dekat.map(c => `<div class="alert warn-alert"><b>Peringatan FEFO:</b>&nbsp;${runtime.esc(c.nama)} kedaluwarsa ${c.sisa_hari === 0 ? 'hari ini' : c.sisa_hari + ' hari lagi'}. Penjualan tetap diizinkan.</div>`).join('');
}

function promoUntukProduk(produk) {
  const promoProduk = promoTerpilih?.promo_produk;
  if (!promoProduk) return false;
  if (promoProduk.cakupan === 'produk') return promoProduk.target === produk.id_produk;
  if (promoProduk.cakupan === 'kategori') return promoProduk.target === produk.kategori;

  return false;
}

function diskonBaris(produk) {
  return promoUntukProduk(produk)
    ? Number(promoTerpilih.diskon_per_produk?.[produk.id_produk] || 0)
    : 0;
}

function tampilkanPromoOtomatis() {
  document.querySelectorAll('#keranjang .promo-produk').forEach(label => {
    const produk = cart[Number(label.dataset.index)];
    const berlaku = produk && promoUntukProduk(produk);

    label.hidden = !berlaku;
    label.textContent = berlaku ? `Promo ${promoTerpilih.promo_produk.nama}: hemat Rp${runtime.fmt(diskonBaris(produk))}` : '';
    label.title = berlaku ? label.textContent : '';
    if (produk) {
      const diskon = diskonBaris(produk);
      const harga = document.querySelector(`[data-harga-produk="${label.dataset.index}"]`);
      const subtotal = document.querySelector(`[data-subtotal-produk="${label.dataset.index}"]`);
      harga.innerHTML = diskon
        ? `<s>Rp${runtime.fmt(produk.harga_jual)}</s> <span class="ok-text">Rp${runtime.fmt(Math.max(0, Math.round((produk.qty * produk.harga_jual - diskon) / produk.qty)))}</span>`
        : `Rp${runtime.fmt(produk.harga_jual)}`;
      subtotal.innerHTML = diskon
        ? `<s class="muted small">Rp${runtime.fmt(Math.round(produk.qty * produk.harga_jual))}</s> <span class="ok-text">Rp${runtime.fmt(Math.round(produk.qty * produk.harga_jual) - diskon)}</span>`
        : `Rp${runtime.fmt(Math.round(produk.qty * produk.harga_jual))}`;
    }
  });

}

async function perbaruiPromoOtomatis() {
  const permintaan = ++promoPermintaan;
  const promoSebelum = JSON.stringify(promoTerpilih);

  if (!cart.length) {
    promoTerpilih = null;
    promoGagal = false;
    tampilkanPromoOtomatis();
    return promoSebelum !== JSON.stringify(promoTerpilih);
  }

  promoGagal = false;
  try {
    const promo = await runtime.api('hitungPromoOtomatis', cart.map(c => ({ id_produk: c.id_produk, qty: c.qty })));
    if (permintaan !== promoPermintaan) return false;

    promoTerpilih = promo.diskon > 0 ? promo : null;
    promoGagal = false;
    tampilkanPromoOtomatis();
    hitungKasir();
  } catch {
    if (permintaan !== promoPermintaan) return false;

    promoTerpilih = null;
    promoGagal = true;
    tampilkanPromoOtomatis();
    hitungKasir();
  }

  return promoSebelum !== JSON.stringify(promoTerpilih);
}

export function setMetode(m) {
  metodePembayaran = m;
  document.querySelectorAll('#segMetode button').forEach(b => {
    const on = b.dataset.m === m;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
  hitungKasir();
}

export function setBayar(v) {
  runtime.$('#bayar').value = runtime.fmt(v);
  hitungKasir();
}

export function renderQuick(total) {
  const box = runtime.$('#quickBayar');
  if (metodePembayaran !== 'Tunai' || total <= 0) { box.innerHTML = ''; return; }
  const opsi = [...new Set([total, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000])]
    .filter(v => v >= total).slice(0, 3);
  box.innerHTML = opsi.map((v, i) =>
    `<button type="button" ${actionAttributes("click", [["setBayar",[v]]])}>${i === 0 ? 'Uang Pas' : 'Rp' + runtime.fmt(v)}</button>`).join('');
}

export function hitungKasir() {
  const subtotalKotor = cart.reduce((a, c) => a + Math.round(c.qty * c.harga_jual), 0);
  const diskonPromoProduk = promoTerpilih?.diskon_produk || 0;
  const diskonPromoStruk = promoTerpilih?.diskon_struk || 0;
  const subtotal = Math.max(0, subtotalKotor - diskonPromoProduk);
  const tk = runtime.$('#tukar');
  let tukarPoin = 0, potongan = 0;
  if (tk && tk.checked && pelangganKasir && pelangganKasir.bisa_tukar) {
    tukarPoin = Math.floor(pelangganKasir.poin / runtime.TOKO.poin_minimal) * runtime.TOKO.poin_minimal;
    potongan = tukarPoin * runtime.TOKO.nilai_poin;
  }
  const total = Math.max(0, subtotal - diskonPromoStruk - potongan);

  const bayarEl = runtime.$('#bayar');
  if (metodePembayaran !== 'Tunai') { bayarEl.value = runtime.fmt(total); bayarEl.disabled = true; }
  else bayarEl.disabled = false;

  const bayar = runtime.num(bayarEl.value);
  const dapat = runtime.$('#hp') && runtime.$('#hp').value.trim() ? Math.floor(total / (runtime.TOKO.poin_per_rupiah || 10000)) : 0;
  hitungPembayaran = { tukarPoin, total };

  runtime.$('#rSub').textContent = 'Rp' + runtime.fmt(subtotal);
  runtime.$('#rPromo').textContent = diskonPromoStruk ? '−Rp' + runtime.fmt(diskonPromoStruk) : 'Rp0';
  runtime.$('#rPoin').textContent = potongan ? '−Rp' + runtime.fmt(potongan) : 'Rp0';
  runtime.$('#rTotal').textContent = 'Rp' + runtime.fmt(total);
  if (metodePembayaran === 'Tunai' && bayarEl.value && bayar < total) {
    runtime.$('#rKembali').textContent = 'Kurang Rp' + runtime.fmt(total - bayar);
  } else {
    runtime.$('#rKembali').textContent = 'Rp' + runtime.fmt(metodePembayaran === 'Tunai' ? Math.max(0, bayar - total) : 0);
  }
  runtime.$('#rPoinDapat').textContent = dapat ? `Dapat ${runtime.fmt(dapat)} poin` : '';
  renderQuick(total);
}

export async function cariPelangganUI() {
  const hp = runtime.$('#hp').value.trim();
  pelangganKasir = null;
  const info = runtime.$('#infoPelanggan');
  if (!hp) { info.innerHTML = ''; return hitungKasir(); }
  if (!/\d/.test(hp)) {
    info.innerHTML = '<div class="infobox muted">Pilih pelanggan dari daftar, atau ketik nomor HP.</div>';
    return hitungKasir();
  }
  try {
    const p = await runtime.api('cariPelanggan', hp);
    if (!p) {
      info.innerHTML = '<div class="infobox muted">Nomor belum terdaftar. Pelanggan baru dibuat saat transaksi disimpan.</div>';
    } else {
      pelangganKasir = p;
      info.innerHTML = `<div class="infobox">
        <div>
          <div class="fw">${runtime.esc(p.nama)}</div>
          <div class="muted small">Saldo: ${runtime.fmt(p.poin)} poin (Rp${runtime.fmt(p.poin * runtime.TOKO.nilai_poin)})</div>
        </div>
        ${p.bisa_tukar
          ? `<label class="check"><input type="checkbox" id="tukar" ${actionAttributes("change", [["hitungKasir",[]]])}><span class="ok-text fw">Tukar poin</span></label>`
          : `<div class="muted small">Belum cukup untuk ditukar (minimal ${runtime.fmt(runtime.TOKO.poin_minimal)} poin).</div>`}
      </div>`;
    }
    hitungKasir();
  } catch (e) { runtime.toast(e.message); }
}

export function daftarPelangganKasir() {
  runtime.openModal(`<h3 style="margin:0 0 14px">Pelanggan baru</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama<input id="kpNama"></label>
      <label class="f">Nomor HP<input id="kpHp" class="mono" inputmode="tel" value="${runtime.esc(runtime.$('#hp') ? runtime.$('#hp').value : '')}"></label>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanPelangganKasir",[]]])}>Simpan</button>
    </div>`);
}

export async function simpanPelangganKasir() {
  try {
    await runtime.api('simpanPelanggan', { id_pelanggan: '', nama: runtime.$('#kpNama').value, no_hp: runtime.$('#kpHp').value });
    const hp = runtime.$('#kpHp').value;
    runtime.closeModal();
    runtime.$('#hp').value = hp;
    await cariPelangganUI();
    runtime.toast('Pelanggan terdaftar.');
  } catch (e) { runtime.toast(e.message); }
}

export function resetKasir() {
  promoPermintaan++;
  cart = [];
  promoTerpilih = null;
  promoGagal = false;
  pelangganKasir = null;
  hitungPembayaran = {};
  permintaanPembayaran = null;
  metodePembayaran = 'Tunai';
}

export async function bayarUI() {
  if (pembayaranSedang) return;
  if (!cart.length) return runtime.toast('Keranjang masih kosong.');

  const tombol = runtime.$('#btnBayar');
  const htmlAwal = tombol.innerHTML;
  pembayaranSedang = true;
  tombol.disabled = true;
  tombol.textContent = 'Memproses…';

  try {
    const promoBerubah = await perbaruiPromoOtomatis();
    if (promoGagal) {
      return runtime.toast('Promo otomatis belum dapat diperiksa. Coba lagi sebelum menyimpan transaksi.');
    }
    if (promoBerubah) {
      return runtime.toast('Promo keranjang diperbarui. Periksa kembali total pembayaran.');
    }

    // Cek harga dan stok terbaru sebelum pembayaran
    const terbaru = await runtime.api('segarkanKeranjang', cart.map(c => c.id_produk));
    if (sinkronKeranjang(terbaru)) {
      renderKeranjang();
      return runtime.toast('Harga atau stok berubah. Periksa keranjang lalu bayar lagi.');
    }

    // Percobaan ulang memakai id yang sama, sehingga tidak membuat transaksi ganda
    permintaanPembayaran = permintaanPembayaran || (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
    const tk = runtime.$('#tukar');
    const tukar = tk && tk.checked && pelangganKasir && pelangganKasir.bisa_tukar ? hitungPembayaran.tukarPoin : 0;
    const metodeDipakai = metodePembayaran;

    // Salinan rincian untuk struk, diambil sebelum keranjang dikosongkan
    const subtotalKotor = cart.reduce((a, c) => a + Math.round(c.qty * c.harga_jual), 0);
    const rincian = {
      items: cart.map(c => ({
        id_produk: c.id_produk, nama: c.nama, satuan: c.satuan, qty: c.qty,
        harga: c.harga_jual,
        hargaPromo: Math.round((Math.round(c.qty * c.harga_jual) - diskonBaris(c)) / c.qty),
        diskonItem: diskonBaris(c),
        subtotal: Math.round(c.qty * c.harga_jual) - diskonBaris(c)
      })),
      subtotal: Math.max(0, subtotalKotor - (promoTerpilih?.diskon_produk || 0)),
      diskonPromo: promoTerpilih?.diskon_struk || 0,
      namaPromo: promoTerpilih?.promo_struk?.nama || '',
      poinDipakai: tukar,
      potonganPoin: tukar * runtime.TOKO.nilai_poin,
      pelanggan: pelangganKasir ? pelangganKasir.nama : ''
    };

    const r = await runtime.api('simpanTransaksi', {
      req_id: permintaanPembayaran,
      items: cart.map(c => ({ id_produk: c.id_produk, qty: c.qty })),
      hp: runtime.$('#hp').value.trim(),
      metode: metodeDipakai,
      bayar: runtime.num(runtime.$('#bayar').value),
      tukar_poin: tukar
    });
    rincian.items = rincian.items.map(item => {
      const diskonItem = Number(r.diskon_per_produk?.[item.id_produk] || 0);
      const subtotalItem = Math.round(item.qty * item.harga) - diskonItem;

      return {
        ...item,
        hargaPromo: item.qty > 0 ? Math.round(subtotalItem / item.qty) : item.harga,
        diskonItem,
        subtotal: subtotalItem
      };
    });
    rincian.subtotal = r.subtotal;
    rincian.diskonPromo = r.diskon_promo;
    rincian.namaPromo = r.nama_promo;
    permintaanPembayaran = null;
    resetKasir();
    tampilkanStruk(r, metodeDipakai, rincian);

    // Transaksi sudah tersimpan, jadi kegagalan memuat ulang layar tidak boleh terlihat seperti kegagalan transaksi
    try {
      await halKasir();
    } catch (e2) {
      runtime.toast('Transaksi tersimpan. Muat ulang halaman jika layar belum berubah.');
    }
  } catch (e) {
    runtime.toast(e.message);
  } finally {
    pembayaranSedang = false;
    tombol.disabled = false;
    tombol.innerHTML = htmlAwal;
  }
}

export function sinkronKeranjang(terbaru) {
  let berubah = false;
  cart = cart.filter(c => {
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

export function tampilkanStruk(r, metode, rincian) {
  const potong = n => (n ? '−Rp' + runtime.fmt(n) : '');
  const lebarStruk = runtime.TOKO.ukuran_struk_mm === 58 ? 58 : 80;
  runtime.openModal(`<div class="struk struk-${lebarStruk}">
    <div class="center"><b>${runtime.esc(runtime.TOKO.nama_toko)}</b>
      <div class="muted small">${runtime.esc(r.no_struk)}</div>
      ${rincian.pelanggan ? `<div class="muted small">Pelanggan: ${runtime.esc(rincian.pelanggan)}</div>` : ''}
    </div>
    <div style="margin-top:8px">
      ${rincian.items.map(i => `<div style="padding:4px 0">
        <div>${runtime.esc(i.nama)}</div>
        <div class="row"><span class="muted small">${runtime.fmtQty(i.qty)} ${runtime.esc(i.satuan)} × ${i.diskonItem ? `<s>Rp${runtime.fmt(i.harga)}</s> <span class="ok-text">Rp${runtime.fmt(i.hargaPromo)}</span>` : `Rp${runtime.fmt(i.harga)}`}</span><span>${runtime.fmt(i.subtotal)}</span></div>
      </div>`).join('')}
    </div>
    <div class="row"><span>Subtotal</span><span>Rp${runtime.fmt(rincian.subtotal)}</span></div>
    ${rincian.diskonPromo ? `<div class="row"><span>Promo ${runtime.esc(rincian.namaPromo || 'Otomatis')}</span><span>${potong(rincian.diskonPromo)}</span></div>` : ''}
    ${rincian.potonganPoin ? `<div class="row"><span>Tukar poin (${runtime.fmt(rincian.poinDipakai)})</span><span>${potong(rincian.potonganPoin)}</span></div>` : ''}
    <div class="row"><b>Total</b><b>Rp${runtime.fmt(r.total)}</b></div>
    <div class="row"><span>Metode</span><span>${runtime.esc(metode)}</span></div>
    <div class="row"><span>Bayar</span><span>Rp${runtime.fmt(r.total + r.kembali)}</span></div>
    <div class="row"><span>Kembali</span><span>Rp${runtime.fmt(r.kembali)}</span></div>
    ${r.poin_didapat ? `<div class="row"><span>Poin didapat</span><span>+${runtime.fmt(r.poin_didapat)}</span></div>
      <div class="row"><span>Saldo poin</span><span>${runtime.fmt(r.poin_saldo)}</span></div>` : ''}
    <div class="row-end" style="margin-top:12px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Tutup</button>
      <button class="btn pri" ${actionAttributes("click", [["print",[]]])}>${runtime.svg(runtime.IKON_STRUK, 16)} Cetak</button>
    </div>
  </div>`);
}

export async function bukaShiftUI() {
  try {
    await runtime.api('bukaShift', runtime.num(runtime.$('#uangAwal').value));
    runtime.toast('Shift dibuka.');
    halKasir();
  } catch (e) { runtime.toast(e.message); }
}

export function tutupShiftUI() {
  runtime.openModal(`<h3 style="margin:0 0 12px">Tutup shift</h3>
    <div class="card" style="padding:12px;margin-bottom:12px">
      <div class="muted small">Saldo perkiraan menurut sistem</div>
      <div class="fw mono">Rp${runtime.fmt(shiftAktif.uang_seharusnya)}</div>
      <div class="muted small">Modal awal + transaksi tunai yang selesai.</div>
    </div>
    <label class="check"><input id="hitungFisik" type="checkbox" ${actionAttributes("change", [["toggleUangFisik",[]]])}> Saya menghitung uang fisik di laci sekarang</label>
    <label class="f hidden" id="labelUangFisik">Hasil hitung uang fisik (Rp)<input id="uangFisik" class="mono" inputmode="numeric" ${actionAttributes("input", [["rp",['@element']]])}></label>
    <div class="row-end" style="margin-top:14px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["tutupShiftSimpan",[]]])}>Tutup shift</button>
    </div>`);
}

export function toggleUangFisik() {
  const dihitung = runtime.$('#hitungFisik').checked;
  runtime.$('#labelUangFisik').classList.toggle('hidden', !dihitung);
  if (dihitung) runtime.$('#uangFisik').focus();
}

export async function tutupShiftSimpan() {
  try {
    const hitungFisik = runtime.$('#hitungFisik').checked;
    if (hitungFisik && !runtime.$('#uangFisik').value.trim()) {
      return runtime.toast('Masukkan hasil hitung uang fisik, atau kosongkan pilihan hitung fisik.');
    }
    const uangFisik = hitungFisik ? runtime.num(runtime.$('#uangFisik').value) : 0;
    const r = await runtime.api('tutupShift', uangFisik, hitungFisik);
    runtime.closeModal();
    runtime.toast(r.sudah_dihitung
      ? `Shift ditutup. Selisih Rp${runtime.fmt(r.selisih)}`
      : 'Shift ditutup. Saldo fisik belum diverifikasi.');
    halKasir();
  } catch (e) { runtime.toast(e.message); }
}
