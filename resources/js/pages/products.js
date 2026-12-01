export async function halProduk() {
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


export function gantiTabProduk(t) { PRODUK_TAB = t; halProduk(); }

export async function isiProduk() {
  PRODUK = await api('listProduk');
  const bisaUbah = ['admin', 'supervisor'].includes(ME.role);
  $('#aksi').innerHTML = bisaUbah ? `<button class="btn pri" onclick="formProduk(null)">+ Tambah produk</button>` : '';
  $('#isiProduk').innerHTML = `<div class="card">
    <div id="tabsProduk" style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap"></div>
    <div style="overflow:auto"><table id="tblProduk"></table></div></div>`;
  gambarProduk();
}

export function filterProduk(p) {
  if (FILTER_PRODUK === 'aktif') return p.status === 'aktif';
  if (FILTER_PRODUK === 'draft') return p.status === 'draft';
  if (FILTER_PRODUK === 'menipis') return p.stok < p.stok_minimum;
  return true;
}

export function gambarProduk() {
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

export function setFilterProduk(k) { FILTER_PRODUK = k; gambarProduk(); }

export function formProdukById(id) { formProduk(PRODUK.find(p => p.id_produk === id) || null); }

export async function formProduk(p) {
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

export async function simpanProdukUI(id) {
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

export async function isiKategori() {
  KATEGORI = await api('listKategori');
  const bisaUbah = ['admin', 'supervisor'].includes(ME.role);
  $('#aksi').innerHTML = bisaUbah ? `<button class="btn pri" onclick="formKategori(null)">+ Tambah kategori</button>` : '';
  $('#isiProduk').innerHTML = `<div class="card"><div style="overflow:auto"><table id="tblKategori"></table></div></div>`;
  gambarKategori();
}

export function gambarKategori() {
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

export function formKategoriById(id) { formKategori(KATEGORI.find(k => k.id_kategori === id) || null); }

export function formKategori(k) {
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

export async function simpanKategoriUI(id) {
  try {
    await api('simpanKategori', { id_kategori: id, nama: $('#kNama').value, keterangan: $('#kKet').value, status: $('#kStatus').value });
    closeModal();
    toast('Kategori disimpan.');
    halKategori();
  } catch (e) { toast(e.message); }
}

export function konfirmasiHapusKategori(id) {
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

export async function hapusKategoriUI(id) {
  try {
    await api('hapusKategori', id);
    closeModal();
    toast('Kategori dihapus.');
    halKategori();
  } catch (e) { toast(e.message); }
}