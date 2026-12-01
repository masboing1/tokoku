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
