export async function halPembelian() {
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
