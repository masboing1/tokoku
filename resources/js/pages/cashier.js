import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halKasir() {
  const [sh, dash, daftar] = await Promise.all([
    runtime.api('getShift'),
    runtime.api('getDashboard'),
    runtime.TOKO.gaya_kasir === 'grid' ? runtime.api('listProdukKasir') : Promise.resolve([])
  ]);
  runtime.PRODUK_GRID = daftar;
  runtime.SHIFT = sh;
  resetKasir();

  const notif = (dash.stok_menipis || 0) + (dash.batch_kedaluwarsa || 0);
  runtime.$('#sub').textContent = 'Transaksi penjualan, scan barcode, poin pelanggan, dan shift kasir';
  runtime.$('#aksi').innerHTML = `<div class="notif">
    <button class="icon-btn" aria-label="Notifikasi ${notif} peringatan" title="Peringatan stok dan kedaluwarsa" ${actionAttributes("click", [["go",["dashboard"]]])}>${runtime.svg(runtime.IKON_LONCENG)}</button>
    ${notif ? `<span class="badge-num">${notif}</span>` : ''}
  </div>`;

  if (!runtime.SHIFT) {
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
        <p style="margin:0">Kasir: <b>${runtime.esc(runtime.ME.nama)}</b> • Buka: <b>${runtime.esc(String(runtime.SHIFT.waktu_buka).slice(11, 16))}</b> • Uang Awal: <b>Rp${runtime.fmt(runtime.SHIFT.uang_awal)}</b> • Perkiraan Tunai: <b>Rp${runtime.fmt(runtime.SHIFT.uang_seharusnya)}</b></p>
      </div>
      <button class="btn" ${actionAttributes("click", [["tutupShiftUI",[]]])}>Tutup Shift</button>
    </section>

    <div class="kasir-grid">
      <div class="col">
        ${bagianProdukKasir()}

        <section class="card flush">
          <div class="card-h">
            <b>Keranjang Belanja (<span id="jumlahItem">0</span> item)</b>
            <button class="link danger" ${actionAttributes("click", [["kosongkanKeranjang",[]]])}>Kosongkan</button>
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
          <div class="scan-row checkout-promo">
            <input id="kodePromo" class="mono" placeholder="Kode promo (opsional)" style="text-transform:uppercase">
            <button class="btn" ${actionAttributes("click", [["terapkanPromo",[]]])}>Terapkan</button>
          </div>
          <div id="infoPromo"></div>
          <div class="checkout-summary">
            <div class="row"><span class="muted">Subtotal</span><b id="rSub">Rp0</b></div>
            <div class="row"><span class="muted">Diskon Promo</span><span class="ok-text" id="rPromo">Rp0</span></div>
            <div class="row"><span class="muted">Tukar Poin</span><span class="ok-text" id="rPoin">Rp0</span></div>
            <div class="row">
              <span class="muted">Diskon Kasir (maks ${runtime.TOKO.diskon_maks}%)</span>
              <span class="inline"><input id="diskon" class="pct mono" inputmode="numeric" value="0" ${actionAttributes("input", [["hitungKasir",[]]])}>%</span>
            </div>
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
      if (runtime.KASIR_PELANGGAN) { runtime.KASIR_PELANGGAN = null; runtime.$('#infoPelanggan').innerHTML = ''; hitungKasir(); }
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
      <div id="gridProduk" class="grid-produk gap-top"></div>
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

export function gambarGridProduk() {
  const box = runtime.$('#gridProduk');
  if (!box) return;
  if (!runtime.PRODUK_GRID.length) { box.innerHTML = '<p class="muted">Belum ada produk aktif.</p>'; return; }
  box.innerHTML = runtime.PRODUK_GRID.map((p, i) => {
    const habis = p.stok <= 0;
    const dekat = p.ada_kedaluwarsa && p.sisa_hari !== null && p.sisa_hari >= 0 && p.sisa_hari <= runtime.TOKO.peringatan_hari;
    const keterangan = habis
      ? '<span class="bad">Habis</span>'
      : 'Stok ' + runtime.fmtQty(p.stok) + (dekat ? ' · <span style="color:var(--warn)">Kedaluwarsa ' + (p.sisa_hari === 0 ? 'hari ini' : p.sisa_hari + ' hari') + '</span>' : '');
    return `<button type="button" class="kartu-produk" ${habis ? 'disabled' : ''} ${actionAttributes("click", [["klikGrid",[i]]])}>
      <span class="kp-nama">${runtime.esc(p.nama)}</span>
      <span class="muted small">${keterangan}</span>
      <span class="kp-harga">Rp${runtime.fmt(p.harga_jual)}<span class="muted small"> / ${runtime.esc(p.satuan)}</span></span>
    </button>`;
  }).join('');
}

export function klikGrid(i) {
  tambahKeranjang(runtime.PRODUK_GRID[i]);
}

export function tambahKeranjang(p) {
  if (p.ada_kedaluwarsa && p.sisa_hari !== null && p.sisa_hari < 0) {
    return runtime.toast(`${p.nama} sudah kedaluwarsa dan tidak bisa dijual.`);
  }
  if (p.stok <= 0) return runtime.toast(`Stok ${p.nama} habis.`);
  const c = runtime.CART.find(x => x.id_produk === p.id_produk);
  const baru = c ? Math.round((c.qty + runtime.stepQty(p.satuan)) * 1000) / 1000 : runtime.stepQty(p.satuan);
  if (baru > p.stok) return runtime.toast(`Stok ${p.nama} tidak cukup (sisa ${runtime.fmtQty(p.stok)} ${p.satuan}).`);
  if (c) c.qty = baru;
  else runtime.CART.push({
    id_produk: p.id_produk, nama: p.nama, barcode: p.barcode, satuan: p.satuan,
    harga_jual: p.harga_jual, stok: p.stok, sisa_hari: p.sisa_hari,
    ada_kedaluwarsa: p.ada_kedaluwarsa, qty: baru
  });
  renderKeranjang();
}

export function ubahQtyDelta(i, d) {
  const c = runtime.CART[i];
  const baru = Math.round((c.qty + d * runtime.stepQty(c.satuan)) * 1000) / 1000;
  if (baru <= 0) { runtime.CART.splice(i, 1); return renderKeranjang(); }
  if (baru > c.stok) return runtime.toast(`Stok ${c.nama} tidak cukup.`);
  c.qty = baru;
  renderKeranjang();
}

export function hapusItem(i) { runtime.CART.splice(i, 1); renderKeranjang(); }

export function kosongkanKeranjang() { runtime.CART = []; renderKeranjang(); }

export function renderKeranjang() {
  runtime.REQ_BAYAR = null;
  runtime.PROMO = null;
  if (runtime.$('#infoPromo')) runtime.$('#infoPromo').innerHTML = '';
  runtime.$('#jumlahItem').textContent = runtime.CART.length;
  runtime.$('#keranjang').innerHTML = runtime.CART.length ? runtime.CART.map((c, i) => `<tr>
      <td>
        <div class="fw">${runtime.esc(c.nama)}</div>
        <div class="muted small mono">${runtime.esc(c.barcode)} · Rp${runtime.fmt(c.harga_jual)} / ${runtime.esc(c.satuan)}</div>
      </td>
      <td>
        <div class="qty">
          <button type="button" ${actionAttributes("click", [["ubahQtyDelta",[i, -1]]])} aria-label="Kurangi">−</button>
          <span>${runtime.fmtQty(c.qty)}</span>
          <button type="button" ${actionAttributes("click", [["ubahQtyDelta",[i, 1]]])} aria-label="Tambah">+</button>
        </div>
      </td>
      <td class="r fw">Rp${runtime.fmt(Math.round(c.qty * c.harga_jual))}</td>
      <td class="r"><button class="icon-btn danger" ${actionAttributes("click", [["hapusItem",[i]]])} aria-label="Hapus ${runtime.esc(c.nama)}">${runtime.svg(runtime.IKON_TONG, 16)}</button></td>
    </tr>`).join('')
    : '<tr><td colspan="4" class="muted" style="text-align:center;padding:24px">Keranjang kosong. Scan produk untuk mulai.</td></tr>';
  renderPeringatan();
  hitungKasir();
}

export function renderPeringatan() {
  const sudah = runtime.CART.filter(c => c.ada_kedaluwarsa && c.sisa_hari !== null && c.sisa_hari < 0);
  const dekat = runtime.CART.filter(c => c.ada_kedaluwarsa && c.sisa_hari !== null && c.sisa_hari >= 0 && c.sisa_hari <= runtime.TOKO.peringatan_hari);
  runtime.$('#peringatan').innerHTML =
    sudah.map(c => `<div class="alert bad-alert">${runtime.esc(c.nama)} sudah kedaluwarsa dan tidak bisa dijual. Hapus dari keranjang.</div>`).join('') +
    dekat.map(c => `<div class="alert warn-alert"><b>Peringatan FEFO:</b>&nbsp;${runtime.esc(c.nama)} kedaluwarsa ${c.sisa_hari === 0 ? 'hari ini' : c.sisa_hari + ' hari lagi'}. Penjualan tetap diizinkan.</div>`).join('');
}

export async function terapkanPromo() {
  const kode = runtime.$('#kodePromo').value.trim();
  if (!kode) return runtime.toast('Masukkan kode promo.');
  if (!runtime.CART.length) return runtime.toast('Keranjang masih kosong.');
  try {
    const r = await runtime.api('cekPromo', kode, runtime.CART.map(c => ({ id_produk: c.id_produk, qty: c.qty })));
    runtime.PROMO = r;
    runtime.$('#infoPromo').innerHTML = `<div class="infobox">
      <div class="row"><div><div class="fw mono">${runtime.esc(r.kode)}</div><div class="muted small">${runtime.esc(r.nama)}</div></div>
      <button class="link danger" ${actionAttributes("click", [["lepasPromo",[]]])}>Lepas</button></div>
      <div class="ok-text fw">Potongan −Rp${runtime.fmt(r.diskon)}</div></div>`;
    hitungKasir();
  } catch (e) { runtime.toast(e.message); }
}

export function lepasPromo() {
  runtime.PROMO = null;
  runtime.$('#infoPromo').innerHTML = '';
  runtime.$('#kodePromo').value = '';
  hitungKasir();
}

export function setMetode(m) {
  runtime.METODE = m;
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
  if (runtime.METODE !== 'Tunai' || total <= 0) { box.innerHTML = ''; return; }
  const opsi = [...new Set([total, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000])]
    .filter(v => v >= total).slice(0, 3);
  box.innerHTML = opsi.map((v, i) =>
    `<button type="button" ${actionAttributes("click", [["setBayar",[v]]])}>${i === 0 ? 'Uang Pas' : 'Rp' + runtime.fmt(v)}</button>`).join('');
}

export function hitungKasir() {
  const sub = runtime.CART.reduce((a, c) => a + Math.round(c.qty * c.harga_jual), 0);
  const persen = runtime.dec(runtime.$('#diskon').value) || 0;
  const dsk = Math.round(sub * persen / 100);
  const promo = runtime.PROMO ? runtime.PROMO.diskon : 0;
  const tk = runtime.$('#tukar');
  let tukarPoin = 0, potongan = 0;
  if (tk && tk.checked && runtime.KASIR_PELANGGAN && runtime.KASIR_PELANGGAN.bisa_tukar) {
    tukarPoin = Math.floor(runtime.KASIR_PELANGGAN.poin / runtime.TOKO.poin_minimal) * runtime.TOKO.poin_minimal;
    potongan = tukarPoin * runtime.TOKO.nilai_poin;
  }
  const total = Math.max(0, sub - dsk - promo - potongan);

  const bayarEl = runtime.$('#bayar');
  if (runtime.METODE !== 'Tunai') { bayarEl.value = runtime.fmt(total); bayarEl.disabled = true; }
  else bayarEl.disabled = false;

  const bayar = runtime.num(bayarEl.value);
  const dapat = runtime.$('#hp') && runtime.$('#hp').value.trim() ? Math.floor(total / (runtime.TOKO.poin_per_rupiah || 10000)) : 0;
  runtime.KASIR_HITUNG = { tukarPoin, total };

  runtime.$('#rSub').textContent = 'Rp' + runtime.fmt(sub);
  runtime.$('#rPromo').textContent = promo ? '−Rp' + runtime.fmt(promo) : 'Rp0';
  runtime.$('#rPoin').textContent = potongan ? '−Rp' + runtime.fmt(potongan) : 'Rp0';
  runtime.$('#rTotal').textContent = 'Rp' + runtime.fmt(total);
  if (runtime.METODE === 'Tunai' && bayarEl.value && bayar < total) {
    runtime.$('#rKembali').textContent = 'Kurang Rp' + runtime.fmt(total - bayar);
  } else {
    runtime.$('#rKembali').textContent = 'Rp' + runtime.fmt(runtime.METODE === 'Tunai' ? Math.max(0, bayar - total) : 0);
  }
  runtime.$('#rPoinDapat').textContent = dapat ? `Dapat ${runtime.fmt(dapat)} poin` : '';
  renderQuick(total);
}

export async function cariPelangganUI() {
  const hp = runtime.$('#hp').value.trim();
  runtime.KASIR_PELANGGAN = null;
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
      runtime.KASIR_PELANGGAN = p;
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
  runtime.CART = [];
  runtime.PROMO = null;
  runtime.KASIR_PELANGGAN = null;
  runtime.KASIR_HITUNG = {};
  runtime.REQ_BAYAR = null;
  runtime.METODE = 'Tunai';
}

export async function bayarUI() {
  if (runtime.BAYAR_SEDANG) return;
  if (!runtime.CART.length) return runtime.toast('Keranjang masih kosong.');

  const tombol = runtime.$('#btnBayar');
  const htmlAwal = tombol.innerHTML;
  runtime.BAYAR_SEDANG = true;
  tombol.disabled = true;
  tombol.textContent = 'Memproses…';

  try {
    // Cek harga dan stok terbaru sebelum pembayaran
    const terbaru = await runtime.api('segarkanKeranjang', runtime.CART.map(c => c.id_produk));
    if (sinkronKeranjang(terbaru)) {
      renderKeranjang();
      return runtime.toast('Harga atau stok berubah. Periksa keranjang lalu bayar lagi.');
    }

    // Percobaan ulang memakai id yang sama, sehingga tidak membuat transaksi ganda
    runtime.REQ_BAYAR = runtime.REQ_BAYAR || (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
    const tk = runtime.$('#tukar');
    const tukar = tk && tk.checked && runtime.KASIR_PELANGGAN && runtime.KASIR_PELANGGAN.bisa_tukar ? runtime.KASIR_HITUNG.tukarPoin : 0;
    const metodeDipakai = runtime.METODE;

    // Salinan rincian untuk struk, diambil sebelum keranjang dikosongkan
    const subtotal = runtime.CART.reduce((a, c) => a + Math.round(c.qty * c.harga_jual), 0);
    const rincian = {
      items: runtime.CART.map(c => ({
        nama: c.nama, satuan: c.satuan, qty: c.qty,
        harga: c.harga_jual, subtotal: Math.round(c.qty * c.harga_jual)
      })),
      subtotal: subtotal,
      diskonKasir: Math.round(subtotal * runtime.dec(runtime.$('#diskon').value) / 100),
      diskonPromo: runtime.PROMO ? runtime.PROMO.diskon : 0,
      kodePromo: runtime.PROMO ? runtime.PROMO.kode : '',
      poinDipakai: tukar,
      potonganPoin: tukar * runtime.TOKO.nilai_poin,
      pelanggan: runtime.KASIR_PELANGGAN ? runtime.KASIR_PELANGGAN.nama : ''
    };

    const r = await runtime.api('simpanTransaksi', {
      req_id: runtime.REQ_BAYAR,
      items: runtime.CART.map(c => ({ id_produk: c.id_produk, qty: c.qty })),
      hp: runtime.$('#hp').value.trim(),
      metode: metodeDipakai,
      bayar: runtime.num(runtime.$('#bayar').value),
      diskon_persen: runtime.dec(runtime.$('#diskon').value),
      tukar_poin: tukar,
      kode_promo: runtime.PROMO ? runtime.PROMO.kode : ''
    });
    runtime.REQ_BAYAR = null;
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
    runtime.BAYAR_SEDANG = false;
    tombol.disabled = false;
    tombol.innerHTML = htmlAwal;
  }
}

export function sinkronKeranjang(terbaru) {
  let berubah = false;
  runtime.CART = runtime.CART.filter(c => {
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
  runtime.openModal(`<div class="struk">
    <div class="center"><b>${runtime.esc(runtime.TOKO.nama_toko)}</b>
      <div class="muted small">${runtime.esc(r.no_struk)}</div>
      ${rincian.pelanggan ? `<div class="muted small">Pelanggan: ${runtime.esc(rincian.pelanggan)}</div>` : ''}
    </div>
    <div style="margin-top:8px">
      ${rincian.items.map(i => `<div style="padding:4px 0">
        <div>${runtime.esc(i.nama)}</div>
        <div class="row"><span class="muted small">${runtime.fmtQty(i.qty)} ${runtime.esc(i.satuan)} × ${runtime.fmt(i.harga)}</span><span>${runtime.fmt(i.subtotal)}</span></div>
      </div>`).join('')}
    </div>
    <div class="row"><span>Subtotal</span><span>Rp${runtime.fmt(rincian.subtotal)}</span></div>
    ${rincian.diskonKasir ? `<div class="row"><span>Diskon</span><span>${potong(rincian.diskonKasir)}</span></div>` : ''}
    ${rincian.diskonPromo ? `<div class="row"><span>Promo ${runtime.esc(rincian.kodePromo)}</span><span>${potong(rincian.diskonPromo)}</span></div>` : ''}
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
      <div class="fw mono">Rp${runtime.fmt(runtime.SHIFT.uang_seharusnya)}</div>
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