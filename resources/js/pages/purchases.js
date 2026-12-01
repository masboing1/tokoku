import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halPembelian() {
  [runtime.SUPPLIER_BELI, runtime.KATEGORI_BELI] = await Promise.all([
    runtime.api('listSupplier').then(l => l.filter(s => s.status === 'aktif')),
    runtime.api('listKategori').then(l => l.filter(k => k.status === 'aktif').map(k => k.nama))
  ]);
  runtime.BELI = [];
  runtime.$('#view').innerHTML = `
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
          ${runtime.SUPPLIER_BELI.map(s => `<option value="${runtime.esc(s.id_supplier)}">${runtime.esc(s.nama)}</option>`).join('')}</select></label>
        <label class="f">Tanggal Masuk<input id="tglFaktur" type="date" value="${runtime.hariIni()}"></label>
      </div>
    </section>

    <section class="card row-wrap" style="justify-content:space-between;align-items:flex-start">
      <div style="flex:1;min-width:260px">
        <div class="scan-input">${runtime.svg(runtime.IKON_SCAN, 20)}<input id="cariBeli" autocomplete="off" placeholder="Scan barcode atau ketik nama produk untuk ditambahkan ke faktur..."></div>
        <div id="hasilBeli" class="gap-top"></div>
      </div>
      <button class="btn" ${actionAttributes("click", [["formProdukBaru",[""]]])}>${runtime.svg(runtime.IKON_TAMBAH)} Tambah Produk Baru</button>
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
          <button class="btn" ${actionAttributes("click", [["simpanDraftUI",[]]])}>Simpan Draft</button>
          <button class="btn pri" ${actionAttributes("click", [["simpanBeliUI",[]]])}>${runtime.svg(runtime.IKON_CENTANG)} Finalisasi Faktur</button>
        </div>
      </div>
    </section>

    <section class="card flush">
      <div class="card-h"><b>Faktur Pembelian Terbaru</b></div>
      <div id="riwayatBeli"></div>
    </section>`;

  runtime.$('#cariBeli').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); cariBeli(); } });
  gambarBaris();
  muatRiwayatBeli();
  runtime.$('#cariBeli').focus();
}


export async function muatRiwayatBeli() {
  try {
    const list = await runtime.api('listPembelian');
    runtime.$('#riwayatBeli').innerHTML = list.length ? list.map(r => `<div class="row" style="padding:12px 16px;border-top:1px solid var(--line);flex-wrap:wrap">
        <div class="row-wrap"><span class="mono">${runtime.esc(r.no_faktur)}</span><span>${runtime.esc(r.supplier) || '-'}</span><span class="muted small">${runtime.tglTampil(r.tanggal)}</span></div>
        <div class="row-wrap"><b>Rp${runtime.fmt(r.total)}</b>
          <span class="pill ${r.status === 'final' ? 'p-ok' : 'p-warn'}">${r.status === 'final' ? 'Final' : 'Draft'}</span>
          ${r.status === 'draft' ? `<button class="btn sm" ${actionAttributes("click", [["lanjutDraft",[r.no_faktur]]])}>Lanjutkan</button>` : ''}
        </div></div>`).join('')
      : '<p class="muted" style="padding:16px">Belum ada faktur.</p>';
  } catch (e) { runtime.$('#riwayatBeli').innerHTML = `<p class="bad" style="padding:16px">${runtime.esc(e.message)}</p>`; }
}

export async function cariBeli() {
  const q = runtime.$('#cariBeli').value.trim();
  const box = runtime.$('#hasilBeli');
  if (!q) { box.innerHTML = ''; return; }
  try {
    const list = await runtime.api('cariProdukBeli', q);
    const exact = list.find(p => p.barcode === q);
    if (exact) { tambahDariProduk(exact); runtime.$('#cariBeli').value = ''; box.innerHTML = ''; return; }
    runtime.HASIL_BELI = list;
    box.innerHTML = list.length
      ? `<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden">` + list.map((p, i) => `<div class="row" style="padding:10px 12px;border-bottom:1px solid var(--line);cursor:pointer;background:var(--surface)" ${actionAttributes("click", [["pilihBeli",[i]]])}>
          <span>${runtime.esc(p.nama)}<div class="muted small"><span class="mono">${runtime.esc(p.barcode)}</span> · stok ${runtime.fmtQty(p.stok)} ${runtime.esc(p.satuan)}</div></span>
          <span class="pill ${p.status === 'aktif' ? 'p-ok' : p.status === 'draft' ? 'p-warn' : 'p-mute'}">${runtime.esc(p.status)}</span></div>`).join('') + '</div>'
        + `<div style="padding-top:10px"><button class="btn sm" ${actionAttributes("click", [["formProdukBaruDariPencarian",[]]])}>+ Tambah sebagai produk baru</button></div>`
      : `<p class="muted">Produk tidak ditemukan. <button class="btn sm" ${actionAttributes("click", [["formProdukBaruDariPencarian",[]]])}>+ Tambah sebagai produk baru</button></p>`;
  } catch (e) { runtime.toast(e.message); }
}

export function pilihBeli(i) {
  tambahDariProduk(runtime.HASIL_BELI[i]);
  runtime.$('#cariBeli').value = '';
  runtime.$('#hasilBeli').innerHTML = '';
  runtime.$('#cariBeli').focus();
}

export function tambahDariProduk(p) {
  if (runtime.BELI.some(b => b.id_produk === p.id_produk)) { runtime.toast('Produk sudah ada di faktur. Ubah qty-nya di tabel.'); return; }
  runtime.BELI.push({
    id_produk: p.id_produk, barcode: p.barcode, nama: p.nama, satuan: p.satuan, kategori: p.kategori,
    ada_kedaluwarsa: p.ada_kedaluwarsa, stok: p.stok, harga_modal: p.harga_modal,
    qty: '', harga_beli: '', tanggal_kedaluwarsa: ''
  });
  gambarBaris();
}

export function formProdukBaru(awal) {
  const numerik = /^\d+runtime.$/.test(awal);
  runtime.openModal(`<h3 style="margin:0 0 14px">Tambah produk baru ke faktur</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama produk<input id="pbNama" value="${runtime.esc(numerik ? '' : awal)}"></label>
      <label class="f">Barcode pabrik (kosong = kode internal)<input id="pbBarcode" class="mono" value="${runtime.esc(numerik ? awal : '')}"></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <label class="f">Satuan<select id="pbSatuan">${runtime.SATUAN.map(s => `<option>${s}</option>`).join('')}</select></label>
        <label class="f">Kategori<select id="pbKategori"><option value="">(tanpa kategori)</option>${runtime.KATEGORI_BELI.map(n => `<option>${runtime.esc(n)}</option>`).join('')}</select></label>
      </div>
      <label class="check"><input type="checkbox" id="pbKed"> Ada tanggal kedaluwarsa (per batch)</label>
      <div class="muted small">Produk baru berstatus draft sampai harga jual diisi di menu Produk &amp; Batch.</div>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["tambahBarisBaruUI",[]]])}>Tambahkan ke faktur</button>
    </div>`);
}

export function tambahBarisBaruUI() {
  const nama = runtime.$('#pbNama').value.trim();
  if (!nama) return runtime.toast('Nama produk wajib diisi.');
  runtime.BELI.push({
    id_produk: '', barcode: runtime.$('#pbBarcode').value.trim(), nama: nama, satuan: runtime.$('#pbSatuan').value,
    kategori: runtime.$('#pbKategori').value, ada_kedaluwarsa: runtime.$('#pbKed').checked, stok: 0, harga_modal: 0,
    qty: '', harga_beli: '', tanggal_kedaluwarsa: ''
  });
  runtime.closeModal();
  runtime.$('#cariBeli').value = '';
  runtime.$('#hasilBeli').innerHTML = '';
  gambarBaris();
}

export function modalBaru(b) {
  const q = runtime.dec(b.qty), h = runtime.num(b.harga_beli);
  if (!q || !h) return null;
  const stokLama = b.id_produk ? Number(b.stok) || 0 : 0;
  const modalLama = b.id_produk ? Number(b.harga_modal) || 0 : 0;
  return Math.round((stokLama * modalLama + q * h) / (stokLama + q));
}

export function gambarBaris() {
  runtime.$('#baris').innerHTML = runtime.BELI.length ? runtime.BELI.map((b, i) => `<tr>
    <td>
      <div class="fw">${runtime.esc(b.nama)}</div>
      <div class="muted small">Satuan: ${runtime.esc(b.satuan)}${b.id_produk ? '' : ' · <span class="pill p-info">Produk baru</span>'}</div>
    </td>
    <td class="mono muted small">${b.barcode ? runtime.esc(b.barcode) : (b.id_produk ? '-' : 'Kode internal')}</td>
    <td class="r"><input class="cell r" inputmode="decimal" value="${runtime.esc(b.qty)}" ${actionAttributes("input", [["setBeliQty",['@element', i]], ["hitungBeli",[]]])}></td>
    <td class="r"><input class="cell r mono" inputmode="numeric" value="${runtime.esc(b.harga_beli)}" ${actionAttributes("input", [["rp",['@element']], ["setBeliHarga",['@element', i]], ["hitungBeli",[]]])}></td>
    <td>${b.ada_kedaluwarsa
      ? `<input type="date" class="cell tgl" value="${runtime.esc(b.tanggal_kedaluwarsa)}" ${actionAttributes("change", [["setBeliTanggal",['@element', i]]])}>`
      : '<span class="muted small">Non-batch</span>'}</td>
    <td class="r mono" id="modal-${i}">-</td>
    <td class="r fw" id="sub-${i}">Rp0</td>
    <td class="r"><button class="icon-btn danger" ${actionAttributes("click", [["hapusBaris",[i]]])} aria-label="Hapus">${runtime.svg(runtime.IKON_TONG, 16)}</button></td>
  </tr>`).join('')
    : '<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">Belum ada barang. Cari produk di atas, atau tambah produk baru.</td></tr>';
  hitungBeli();
}

export function hitungBeli() {
  let total = 0, unit = 0;
  runtime.BELI.forEach((b, i) => {
    const q = runtime.dec(b.qty), h = runtime.num(b.harga_beli);
    const sub = Math.round(q * h);
    total += sub; unit += q;
    const m = modalBaru(b);
    const elM = document.getElementById('modal-' + i), elS = document.getElementById('sub-' + i);
    if (elM) elM.textContent = m === null ? '-' : 'Rp' + runtime.fmt(m);
    if (elS) elS.textContent = 'Rp' + runtime.fmt(sub);
  });
  runtime.$('#totalBeli').textContent = 'Rp' + runtime.fmt(Math.round(total));
  runtime.$('#ringkasBeli').textContent = `Total Faktur (${runtime.fmtQty(unit)} unit masuk • ${runtime.BELI.length} item)`;
}

export function hapusBaris(i) { runtime.BELI.splice(i, 1); gambarBaris(); }

export function ambilFormFaktur() {
  return {
    no_faktur: runtime.$('#noFaktur').value.trim(),
    id_supplier: runtime.$('#idSupplier').value,
    tanggal: runtime.$('#tglFaktur').value,
    items: runtime.BELI.map(b => ({
      id_produk: b.id_produk, barcode: b.barcode, nama: b.nama, satuan: b.satuan, kategori: b.kategori,
      qty: runtime.dec(b.qty), harga_beli: runtime.num(b.harga_beli), ada_kedaluwarsa: b.ada_kedaluwarsa,
      tanggal_kedaluwarsa: b.tanggal_kedaluwarsa
    }))
  };
}

export async function simpanDraftUI() {
  const f = ambilFormFaktur();
  if (!f.no_faktur) return runtime.toast('Nomor faktur wajib diisi.');
  try {
    const r = await runtime.api('simpanDraftPembelian', f);
    runtime.toast(`Draft ${r.no_faktur} disimpan.`);
    muatRiwayatBeli();
  } catch (e) { runtime.toast(e.message); }
}

export async function simpanBeliUI() {
  const f = ambilFormFaktur();
  if (!f.items.length) return runtime.toast('Faktur belum berisi barang.');
  try {
    const r = await runtime.api('simpanPembelian', f);
    runtime.toast(`Faktur ${r.no_faktur} final. Total Rp${runtime.fmt(r.total)}`);
    halPembelian();
  } catch (e) { runtime.toast(e.message); }
}

export async function lanjutDraft(noFaktur) {
  try {
    const d = await runtime.api('getDraftPembelian', noFaktur);
    await halPembelian();
    runtime.$('#noFaktur').value = d.no_faktur;
    runtime.$('#idSupplier').value = d.id_supplier;
    runtime.$('#tglFaktur').value = d.tanggal;
    runtime.BELI = d.items.map(it => ({
      id_produk: it.id_produk, barcode: it.barcode, nama: it.nama, satuan: it.satuan, kategori: it.kategori,
      ada_kedaluwarsa: it.ada_kedaluwarsa, stok: it.stok, harga_modal: it.harga_modal,
      qty: String(it.qty), harga_beli: runtime.fmt(it.harga_beli), tanggal_kedaluwarsa: it.tanggal_kedaluwarsa
    }));
    gambarBaris();
  } catch (e) { runtime.toast(e.message); }
}