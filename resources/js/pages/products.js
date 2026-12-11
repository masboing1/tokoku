import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
import { bukaDialogHapus } from '../core/delete-dialog.js';
export async function halProduk() {
  const bisaKategori = ['admin', 'supervisor'].includes(runtime.ME.role);
  if (runtime.PRODUK_TAB === 'kategori' && !bisaKategori) runtime.PRODUK_TAB = 'produk';
  runtime.$('#view').innerHTML = `
    <div class="tabs" style="margin-bottom:14px">
      <button class="btn sm ${runtime.PRODUK_TAB === 'produk' ? 'pri' : ''}" ${actionAttributes("click", [["gantiTabProduk",["produk"]]])}>Produk &amp; Batch</button>
      ${bisaKategori ? `<button class="btn sm ${runtime.PRODUK_TAB === 'kategori' ? 'pri' : ''}" ${actionAttributes("click", [["gantiTabProduk",["kategori"]]])}>Kategori</button>` : ''}
    </div>
    <div id="isiProduk"></div>`;
  if (runtime.PRODUK_TAB === 'kategori') return isiKategori();
  return isiProduk();
}


export function gantiTabProduk(t) { runtime.PRODUK_TAB = t; halProduk(); }

export async function isiProduk() {
  runtime.PRODUK = await runtime.api('listProduk');
  const bisaUbah = ['admin', 'supervisor'].includes(runtime.ME.role);
  runtime.$('#aksi').innerHTML = bisaUbah ? `<button class="btn pri" ${actionAttributes("click", [["formProduk",[null]]])}>+ Tambah produk</button>` : '';
  runtime.$('#isiProduk').innerHTML = `<div class="card">
    <div id="tabsProduk" class="tabs-pill" role="tablist" aria-label="Filter status produk" style="margin-bottom:12px"></div>
    <div style="overflow:auto"><table id="tblProduk"></table></div></div>`;
  gambarProduk();
}

export function filterProduk(p) {
  if (runtime.FILTER_PRODUK === 'aktif') return p.status === 'aktif';
  if (runtime.FILTER_PRODUK === 'draft') return p.status === 'draft';
  if (runtime.FILTER_PRODUK === 'menipis') return p.stok < p.stok_minimum;
  return true;
}

export function gambarProduk() {
  const tabs = [['semua', 'Semua', runtime.PRODUK.length], ['aktif', 'Aktif', runtime.PRODUK.filter(p => p.status === 'aktif').length],
    ['draft', 'Draf', runtime.PRODUK.filter(p => p.status === 'draft').length], ['menipis', 'Stok menipis', runtime.PRODUK.filter(p => p.stok < p.stok_minimum).length]];
  runtime.$('#tabsProduk').innerHTML = tabs.map(([k, l, n]) =>
    `<button type="button" class="tab ${runtime.FILTER_PRODUK === k ? 'active' : ''}" role="tab" aria-selected="${runtime.FILTER_PRODUK === k}" ${actionAttributes("click", [["setFilterProduk",[k]]])}>${l} (${n})</button>`).join('');
  const list = runtime.PRODUK.filter(filterProduk);
  const bisaHapus = runtime.ME.role === 'admin';
  const pillStatus = s => `<span class="pill ${s === 'aktif' ? 'p-ok' : s === 'draft' ? 'p-warn' : 'p-mute'}">${runtime.esc(s)}</span>`;
  runtime.$('#tblProduk').innerHTML = `<thead><tr>
      <th>Produk</th><th>Barcode</th><th>Kategori</th><th class="r">Harga modal</th><th class="r">Harga jual</th>
      <th class="r">Stok</th><th>Kedaluwarsa</th><th>Status</th><th></th></tr></thead>
    <tbody>${list.length ? list.map(p => `<tr style="cursor:pointer" ${actionAttributes("click", [["formProdukById",[p.id_produk]]])}>
      <td>${runtime.esc(p.nama)}${p.stok < p.stok_minimum ? ' <span class="pill p-bad">Menipis</span>' : ''}</td>
      <td class="mono muted">${runtime.esc(p.barcode)}</td><td class="muted">${runtime.esc(p.kategori) || '-'}</td>
      <td class="r">${runtime.fmt(p.harga_modal)}</td><td class="r">${p.harga_jual ? runtime.fmt(p.harga_jual) : '-'}</td>
      <td class="r">${runtime.fmtQty(p.stok)} ${runtime.esc(p.satuan)}</td>
      <td>${p.kedaluwarsa_terdekat ? runtime.tglTampil(p.kedaluwarsa_terdekat) + ' (' + p.sisa_hari + ' hari)' : '-'}</td>
      <td>${pillStatus(p.status)}</td><td class="r">${bisaHapus ? `<button type="button" class="icon-btn danger delete-trigger" title="Hapus produk ${runtime.esc(p.nama)}" aria-label="Hapus produk ${runtime.esc(p.nama)}" ${actionAttributes("click", [["konfirmasiHapusProduk",[p.id_produk]]])}>${runtime.svg(runtime.IKON_TONG, 16)}</button>` : ''}</td></tr>`).join('')
      : '<tr><td colspan="9" class="muted">Belum ada produk di kategori ini.</td></tr>'}</tbody>`;
}

export function konfirmasiHapusProduk(id) {
  const produk = runtime.PRODUK.find(item => item.id_produk === id);
  if (!produk) return;

  bukaDialogHapus({
    entity: 'produk',
    name: produk.nama,
    note: 'Produk yang memiliki batch atau riwayat stok/transaksi tidak dapat dihapus. Ubah statusnya menjadi nonaktif untuk menyembunyikannya.',
    action: 'hapusProdukUI',
    id,
  });
}

export async function hapusProdukUI(id) {
  try {
    await runtime.api('hapusProduk', id);
    runtime.closeModal();
    runtime.toast('Produk dihapus.');
    await halProduk();
  } catch (e) { runtime.toast(e.message); }
}

export function setFilterProduk(k) { runtime.FILTER_PRODUK = k; gambarProduk(); }

export function formProdukById(id) { formProduk(runtime.PRODUK.find(p => p.id_produk === id) || null); }

export async function formProduk(p) {
  p = p || {};
  const daftar = (await runtime.api('listKategori')).filter(k => k.status === 'aktif').map(k => k.nama);
  if (p.kategori && !daftar.includes(p.kategori)) daftar.push(p.kategori);
  runtime.openModal(`<h3 style="margin:0 0 14px">${p.id_produk ? 'Ubah produk' : 'Produk baru'}</h3>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <label class="f" style="grid-column:1/-1">Nama produk<input id="fNama" value="${runtime.esc(p.nama || '')}"></label>
      <label class="f">Barcode (kosong = kode internal otomatis)<input id="fBarcode" class="mono" value="${runtime.esc(p.jenis_kode === 'pabrik' ? p.barcode : '')}"></label>
      <label class="f">Kategori<select id="fKategori"><option value="">(tanpa kategori)</option>${daftar.map(n => `<option ${p.kategori === n ? 'selected' : ''}>${runtime.esc(n)}</option>`).join('')}</select></label>
      <label class="f">Satuan<select id="fSatuan">${['pcs','kg','gram','liter','pack'].map(s => `<option ${p.satuan === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label class="f">Harga jual (Rp)<input id="fHargaJual" inputmode="numeric" value="${p.harga_jual ? runtime.fmt(p.harga_jual) : ''}" ${actionAttributes("input", [["rp",['@element']]])}></label>
      <label class="f">Stok minimum<input id="fMin" inputmode="numeric" value="${p.stok_minimum || 0}"></label>
      <label class="f" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="fKed" ${p.ada_kedaluwarsa ? 'checked' : ''}> Ada tanggal kedaluwarsa</label>
      <label class="f">Status<select id="fStatus">${['draft','aktif','nonaktif'].map(s => `<option ${(p.status || 'draft') === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanProdukUI",[p.id_produk || '']]])}>Simpan</button></div>`);
}

export async function simpanProdukUI(id) {
  try {
    await runtime.api('simpanProduk', {
      id_produk: id, nama: runtime.$('#fNama').value, barcode: runtime.$('#fBarcode').value, kategori: runtime.$('#fKategori').value,
      satuan: runtime.$('#fSatuan').value, harga_jual: runtime.num(runtime.$('#fHargaJual').value), stok_minimum: runtime.num(runtime.$('#fMin').value),
      ada_kedaluwarsa: runtime.$('#fKed').checked, status: runtime.$('#fStatus').value
    });
    runtime.closeModal();
    runtime.toast('Produk disimpan.');
    halProduk();
  } catch (e) { runtime.toast(e.message); }
}

export async function isiKategori() {
  runtime.KATEGORI = await runtime.api('listKategori');
  const bisaUbah = ['admin', 'supervisor'].includes(runtime.ME.role);
  runtime.$('#aksi').innerHTML = bisaUbah ? `<button class="btn pri" ${actionAttributes("click", [["formKategori",[null]]])}>+ Tambah kategori</button>` : '';
  runtime.$('#isiProduk').innerHTML = `<div class="card"><div style="overflow:auto"><table id="tblKategori"></table></div></div>`;
  gambarKategori();
}

export function gambarKategori() {
  const bisaUbah = ['admin', 'supervisor'].includes(runtime.ME.role);
  const bisaHapus = runtime.ME.role === 'admin';
  runtime.$('#tblKategori').innerHTML = `<thead><tr><th>Nama kategori</th><th>Keterangan</th><th class="r">Jumlah produk</th><th>Status</th><th></th></tr></thead>
    <tbody>${runtime.KATEGORI.length ? runtime.KATEGORI.map(k => `<tr>
      <td><b>${runtime.esc(k.nama)}</b></td>
      <td class="muted">${runtime.esc(k.keterangan) || '-'}</td>
      <td class="r">${runtime.fmt(k.jumlah_produk)}</td>
      <td><span class="pill ${k.status === 'aktif' ? 'p-ok' : 'p-mute'}">${runtime.esc(k.status)}</span></td>
      <td class="r" style="white-space:nowrap"><div class="delete-row-actions">
        ${bisaUbah ? `<button class="btn sm" ${actionAttributes("click", [["formKategoriById",[k.id_kategori]]])}>Ubah</button>` : ''}
        ${bisaHapus ? `<button type="button" class="icon-btn danger delete-trigger" title="Hapus kategori ${runtime.esc(k.nama)}" aria-label="Hapus kategori ${runtime.esc(k.nama)}" ${actionAttributes("click", [["konfirmasiHapusKategori",[k.id_kategori]]])}>${runtime.svg(runtime.IKON_TONG, 16)}</button>` : ''}
      </div></td></tr>`).join('') : '<tr><td colspan="5" class="muted">Belum ada kategori.</td></tr>'}</tbody>`;
}

export function formKategoriById(id) { formKategori(runtime.KATEGORI.find(k => k.id_kategori === id) || null); }

export function formKategori(k) {
  k = k || {};
  runtime.openModal(`<h3 style="margin:0 0 14px">${k.id_kategori ? 'Ubah kategori' : 'Kategori baru'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama kategori<input id="kNama" maxlength="40" value="${runtime.esc(k.nama || '')}"></label>
      <label class="f">Keterangan (opsional)<input id="kKet" value="${runtime.esc(k.keterangan || '')}"></label>
      <label class="f">Status<select id="kStatus">${['aktif','nonaktif'].map(s => `<option ${(k.status || 'aktif') === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <div class="muted" style="font-size:12px">Kategori nonaktif tidak muncul di pilihan produk baru, tetapi produk lama tetap memakainya.</div>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanKategoriUI",[k.id_kategori || '']]])}>Simpan</button></div>`);
}

export async function simpanKategoriUI(id) {
  try {
    await runtime.api('simpanKategori', { id_kategori: id, nama: runtime.$('#kNama').value, keterangan: runtime.$('#kKet').value, status: runtime.$('#kStatus').value });
    runtime.closeModal();
    runtime.toast('Kategori disimpan.');
    runtime.halKategori();
  } catch (e) { runtime.toast(e.message); }
}

export function konfirmasiHapusKategori(id) {
  const k = runtime.KATEGORI.find(x => x.id_kategori === id);
  if (!k) return;

  const dependencies = [];
  if (k.jumlah_produk) dependencies.push(`${k.jumlah_produk} produk`);
  if (k.jumlah_promo) dependencies.push(`${k.jumlah_promo} promo`);

  bukaDialogHapus({
    entity: 'kategori',
    name: k.nama,
    note: 'Kategori yang digunakan produk atau promo tidak dapat dihapus.',
    action: 'hapusKategoriUI',
    id,
    blockedMessage: dependencies.length
      ? `Kategori ini masih dipakai ${dependencies.join(' dan ')}. Nonaktifkan kategori atau pindahkan data terkait terlebih dahulu.`
      : '',
  });
}

export async function hapusKategoriUI(id) {
  try {
    await runtime.api('hapusKategori', id);
    runtime.closeModal();
    runtime.toast('Kategori dihapus.');
    runtime.halKategori();
  } catch (e) { runtime.toast(e.message); }
}