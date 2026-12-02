import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
import { bukaDialogHapus } from '../core/delete-dialog.js';
export async function halPelanggan() {
  runtime.$('#aksi').innerHTML = `<button class="btn pri" ${actionAttributes("click", [["formPelanggan",[null]]])}>+ Tambah pelanggan</button>`;
  runtime.$('#view').innerHTML = `<div class="card">
    <input id="cariPel" placeholder="Cari nama atau nomor HP" style="max-width:360px;margin-bottom:12px" ${actionAttributes("input", [["cariPelangganDebounced",[]]])}>
    <div style="overflow:auto"><table id="tblPel"></table></div></div>`;
  await cariPelangganList();
}


export async function cariPelangganList() {
  runtime.PELANGGAN = await runtime.api('listPelanggan', runtime.$('#cariPel').value.trim());
  const bisaUbah = runtime.ME.role === 'admin';
  runtime.$('#tblPel').innerHTML = `<thead><tr><th>Nama</th><th>No. HP</th><th class="r">Poin</th><th class="r">Total belanja</th><th>Terakhir belanja</th><th></th></tr></thead>
    <tbody>${runtime.PELANGGAN.length ? runtime.PELANGGAN.map(p => `<tr>
      <td><b>${runtime.esc(p.nama)}</b></td>
      <td class="mono">${runtime.esc(p.no_hp) || '-'}</td>
      <td class="r">${runtime.fmt(p.poin)}</td>
      <td class="r">Rp${runtime.fmt(p.total_belanja)}</td>
      <td>${runtime.tglTampil(p.terakhir_belanja)}</td>
      <td class="r"><div class="delete-row-actions">${bisaUbah ? `<button class="btn sm" ${actionAttributes("click", [["formPelangganById",[p.id_pelanggan]]])}>Ubah</button>
        <button type="button" class="icon-btn danger delete-trigger" title="Hapus pelanggan ${runtime.esc(p.nama)}" aria-label="Hapus pelanggan ${runtime.esc(p.nama)}" ${actionAttributes("click", [["konfirmasiHapusPelanggan",[p.id_pelanggan]]])}>${runtime.svg(runtime.IKON_TONG, 16)}</button>` : ''}</div></td></tr>`).join('')
      : '<tr><td colspan="6" class="muted">Belum ada pelanggan.</td></tr>'}</tbody>`;
}

export function konfirmasiHapusPelanggan(id) {
  const pelanggan = runtime.PELANGGAN.find(item => item.id_pelanggan === id);
  if (!pelanggan) return;

  bukaDialogHapus({
    entity: 'pelanggan',
    name: pelanggan.nama,
    note: 'Pelanggan yang memiliki riwayat transaksi tidak dapat dihapus.',
    action: 'hapusPelangganUI',
    id,
  });
}

export async function hapusPelangganUI(id) {
  try {
    await runtime.api('hapusPelanggan', id);
    runtime.closeModal();
    runtime.toast('Pelanggan dihapus.');
    await cariPelangganList();
  } catch (e) { runtime.toast(e.message); }
}

export function formPelangganById(id) { formPelanggan(runtime.PELANGGAN.find(p => p.id_pelanggan === id) || null); }

export function formPelanggan(p) {
  p = p || {};
  runtime.openModal(`<h3 style="margin:0 0 14px">${p.id_pelanggan ? 'Ubah pelanggan' : 'Pelanggan baru'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama<input id="pNama" value="${runtime.esc(p.nama || '')}"></label>
      <label class="f">Nomor HP<input id="pHp" class="mono" inputmode="tel" value="${runtime.esc(p.no_hp || '')}"></label>
      ${p.id_pelanggan ? '<div class="muted" style="font-size:12px">Poin tidak bisa diubah dari sini. Poin berubah otomatis saat transaksi.</div>' : ''}
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanPelangganUI",[p.id_pelanggan || '']]])}>Simpan</button></div>`);
}

export async function simpanPelangganUI(id) {
  try {
    await runtime.api('simpanPelanggan', { id_pelanggan: id, nama: runtime.$('#pNama').value, no_hp: runtime.$('#pHp').value });
    runtime.closeModal();
    runtime.toast('Pelanggan disimpan.');
    cariPelangganList();
  } catch (e) { runtime.toast(e.message); }
}