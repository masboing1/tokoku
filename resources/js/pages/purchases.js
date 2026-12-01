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


export async function muatRiwayatBeli() {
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

export async function cariBeli() {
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

export function pilihBeli(i) {
  tambahDariProduk(HASIL_BELI[i]);
  $('#cariBeli').value = '';
  $('#hasilBeli').innerHTML = '';
  $('#cariBeli').focus();
}

export function tambahDariProduk(p) {
  if (BELI.some(b => b.id_produk === p.id_produk)) { toast('Produk sudah ada di faktur. Ubah qty-nya di tabel.'); return; }
  BELI.push({
    id_produk: p.id_produk, barcode: p.barcode, nama: p.nama, satuan: p.satuan, kategori: p.kategori,
    ada_kedaluwarsa: p.ada_kedaluwarsa, stok: p.stok, harga_modal: p.harga_modal,
    qty: '', harga_beli: '', tanggal_kedaluwarsa: ''
  });
  gambarBaris();
}

export function formProdukBaru(awal) {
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

export function tambahBarisBaruUI() {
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

export function modalBaru(b) {
  const q = dec(b.qty), h = num(b.harga_beli);
  if (!q || !h) return null;
  const stokLama = b.id_produk ? Number(b.stok) || 0 : 0;
  const modalLama = b.id_produk ? Number(b.harga_modal) || 0 : 0;
  return Math.round((stokLama * modalLama + q * h) / (stokLama + q));
}

export function gambarBaris() {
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

export function hitungBeli() {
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

export function hapusBaris(i) { BELI.splice(i, 1); gambarBaris(); }

export function ambilFormFaktur() {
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

export async function simpanDraftUI() {
  const f = ambilFormFaktur();
  if (!f.no_faktur) return toast('Nomor faktur wajib diisi.');
  try {
    const r = await api('simpanDraftPembelian', f);
    toast(`Draft ${r.no_faktur} disimpan.`);
    muatRiwayatBeli();
  } catch (e) { toast(e.message); }
}

export async function simpanBeliUI() {
  const f = ambilFormFaktur();
  if (!f.items.length) return toast('Faktur belum berisi barang.');
  try {
    const r = await api('simpanPembelian', f);
    toast(`Faktur ${r.no_faktur} final. Total Rp${fmt(r.total)}`);
    halPembelian();
  } catch (e) { toast(e.message); }
}

export async function lanjutDraft(noFaktur) {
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