import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
import { bukaDialogHapus } from '../core/delete-dialog.js';
export async function halSupplier() {
  runtime.SUPPLIER = await runtime.api('listSupplier');
  const bisaHapus = runtime.ME.role === 'admin';
  runtime.$('#aksi').innerHTML = `<button class="btn pri" ${actionAttributes("click", [["formSupplier",[null]]])}>+ Tambah supplier</button>`;
  runtime.$('#view').innerHTML = `<div class="card" style="overflow:auto"><table>
    <thead><tr><th>Nama</th><th>Kontak</th><th>Alamat</th><th>Status</th><th></th></tr></thead>
    <tbody>${runtime.SUPPLIER.length ? runtime.SUPPLIER.map(s => `<tr>
      <td><b>${runtime.esc(s.nama)}</b></td>
      <td class="mono muted">${runtime.esc(s.kontak) || '-'}</td>
      <td class="muted">${runtime.esc(s.alamat) || '-'}</td>
      <td><span class="pill ${s.status === 'aktif' ? 'p-ok' : 'p-mute'}">${runtime.esc(s.status)}</span></td>
      <td class="r"><div class="delete-row-actions"><button class="btn sm" ${actionAttributes("click", [["formSupplierById",[s.id_supplier]]])}>Ubah</button>
        ${bisaHapus ? `<button type="button" class="icon-btn danger delete-trigger" title="Hapus supplier ${runtime.esc(s.nama)}" aria-label="Hapus supplier ${runtime.esc(s.nama)}" ${actionAttributes("click", [["konfirmasiHapusSupplier",[s.id_supplier]]])}>${runtime.svg(runtime.IKON_TONG, 16)}</button>` : ''}</div></td></tr>`).join('')
      : '<tr><td colspan="5" class="muted">Belum ada supplier.</td></tr>'}</tbody></table></div>`;
}

export function konfirmasiHapusSupplier(id) {
  const supplier = runtime.SUPPLIER.find(item => item.id_supplier === id);
  if (!supplier) return;

  bukaDialogHapus({
    entity: 'supplier',
    name: supplier.nama,
    note: 'Supplier yang memiliki riwayat pembelian tidak dapat dihapus.',
    action: 'hapusSupplierUI',
    id,
  });
}

export async function hapusSupplierUI(id) {
  try {
    await runtime.api('hapusSupplier', id);
    runtime.closeModal();
    runtime.toast('Supplier dihapus.');
    await halSupplier();
  } catch (e) { runtime.toast(e.message); }
}

export function formSupplierById(id) { formSupplier(runtime.SUPPLIER.find(s => s.id_supplier === id) || null); }

export function formSupplier(s) {
  s = s || {};
  runtime.openModal(`<h3 style="margin:0 0 14px">${s.id_supplier ? 'Ubah supplier' : 'Supplier baru'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama supplier<input id="sNama" value="${runtime.esc(s.nama || '')}"></label>
      <label class="f">Kontak (nomor HP atau telepon)<input id="sKontak" class="mono" inputmode="tel" value="${runtime.esc(s.kontak || '')}"></label>
      <label class="f">Alamat<input id="sAlamat" value="${runtime.esc(s.alamat || '')}"></label>
      <label class="f">Status<select id="sStatus">${['aktif','nonaktif'].map(x => `<option ${(s.status || 'aktif') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <div class="muted" style="font-size:12px">Supplier nonaktif tidak bisa dipilih di faktur baru, tetapi riwayat pembelian tetap tersimpan.</div>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanSupplierUI",[s.id_supplier || '']]])}>Simpan</button></div>`);
}

export async function simpanSupplierUI(id) {
  try {
    await runtime.api('simpanSupplier', { id_supplier: id, nama: runtime.$('#sNama').value, kontak: runtime.$('#sKontak').value,
      alamat: runtime.$('#sAlamat').value, status: runtime.$('#sStatus').value });
    runtime.closeModal();
    runtime.toast('Supplier disimpan.');
    halSupplier();
  } catch (e) { runtime.toast(e.message); }
}