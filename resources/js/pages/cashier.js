export async function halKasir() {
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


export function bagianProdukKasir() {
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

export function gambarGridProduk() {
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

export function klikGrid(i) {
  tambahKeranjang(PRODUK_GRID[i]);
}

export function tambahKeranjang(p) {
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

export function ubahQtyDelta(i, d) {
  const c = CART[i];
  const baru = Math.round((c.qty + d * stepQty(c.satuan)) * 1000) / 1000;
  if (baru <= 0) { CART.splice(i, 1); return renderKeranjang(); }
  if (baru > c.stok) return toast(`Stok ${c.nama} tidak cukup.`);
  c.qty = baru;
  renderKeranjang();
}

export function hapusItem(i) { CART.splice(i, 1); renderKeranjang(); }

export function kosongkanKeranjang() { CART = []; renderKeranjang(); }

export function renderKeranjang() {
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

export function renderPeringatan() {
  const sudah = CART.filter(c => c.ada_kedaluwarsa && c.sisa_hari !== null && c.sisa_hari < 0);
  const dekat = CART.filter(c => c.ada_kedaluwarsa && c.sisa_hari !== null && c.sisa_hari >= 0 && c.sisa_hari <= TOKO.peringatan_hari);
  $('#peringatan').innerHTML =
    sudah.map(c => `<div class="alert bad-alert">${esc(c.nama)} sudah kedaluwarsa dan tidak bisa dijual. Hapus dari keranjang.</div>`).join('') +
    dekat.map(c => `<div class="alert warn-alert"><b>Peringatan FEFO:</b>&nbsp;${esc(c.nama)} kedaluwarsa ${c.sisa_hari === 0 ? 'hari ini' : c.sisa_hari + ' hari lagi'}. Penjualan tetap diizinkan.</div>`).join('');
}

export async function terapkanPromo() {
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

export function lepasPromo() {
  PROMO = null;
  $('#infoPromo').innerHTML = '';
  $('#kodePromo').value = '';
  hitungKasir();
}

export function setMetode(m) {
  METODE = m;
  document.querySelectorAll('#segMetode button').forEach(b => {
    const on = b.dataset.m === m;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
  hitungKasir();
}

export function setBayar(v) {
  $('#bayar').value = fmt(v);
  hitungKasir();
}

export function renderQuick(total) {
  const box = $('#quickBayar');
  if (METODE !== 'Tunai' || total <= 0) { box.innerHTML = ''; return; }
  const opsi = [...new Set([total, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000])]
    .filter(v => v >= total).slice(0, 3);
  box.innerHTML = opsi.map((v, i) =>
    `<button type="button" onclick="setBayar(${v})">${i === 0 ? 'Uang Pas' : 'Rp' + fmt(v)}</button>`).join('');
}

export function hitungKasir() {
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

export async function cariPelangganUI() {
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

export function daftarPelangganKasir() {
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

export async function simpanPelangganKasir() {
  try {
    await api('simpanPelanggan', { id_pelanggan: '', nama: $('#kpNama').value, no_hp: $('#kpHp').value });
    const hp = $('#kpHp').value;
    closeModal();
    $('#hp').value = hp;
    await cariPelangganUI();
    toast('Pelanggan terdaftar.');
  } catch (e) { toast(e.message); }
}

export function resetKasir() {
  CART = [];
  PROMO = null;
  KASIR_PELANGGAN = null;
  KASIR_HITUNG = {};
  REQ_BAYAR = null;
  METODE = 'Tunai';
}

export async function bayarUI() {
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

export function sinkronKeranjang(terbaru) {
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

export function tampilkanStruk(r, metode, rincian) {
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

export async function bukaShiftUI() {
  try {
    await api('bukaShift', num($('#uangAwal').value));
    toast('Shift dibuka.');
    halKasir();
  } catch (e) { toast(e.message); }
}

export function tutupShiftUI() {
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

export function toggleUangFisik() {
  const dihitung = $('#hitungFisik').checked;
  $('#labelUangFisik').classList.toggle('hidden', !dihitung);
  if (dihitung) $('#uangFisik').focus();
}

export async function tutupShiftSimpan() {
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