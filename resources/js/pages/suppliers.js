import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halSupplier() {
  runtime.SUPPLIER = await runtime.api('listSupplier');
  runtime.$('#aksi').innerHTML = `<button class="btn pri" ${actionAttributes("click", [["formSupplier",[null]]])}>+ Tambah supplier</button>`;
  runtime.$('#view').innerHTML = `<div class="card" style="overflow:auto"><table>
    <thead><tr><th>Nama</th><th>Kontak</th><th>Alamat</th><th>Status</th><th></th></tr></thead>
    <tbody>${runtime.SUPPLIER.length ? runtime.SUPPLIER.map(s => `<tr>
      <td><b>${runtime.esc(s.nama)}</b></td>
      <td class="mono muted">${runtime.esc(s.kontak) || '-'}</td>
      <td class="muted">${runtime.esc(s.alamat) || '-'}</td>
      <td><span class="pill ${s.status === 'aktif' ? 'p-ok' : 'p-mute'}">${runtime.esc(s.status)}</span></td>
      <td class="r"><button class="btn sm" ${actionAttributes("click", [["formSupplierById",[s.id_supplier]]])}>Ubah</button></td></tr>`).join('')
      : '<tr><td colspan="5" class="muted">Belum ada supplier.</td></tr>'}</tbody></table></div>`;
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