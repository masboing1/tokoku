export async function halSupplier() {
  SUPPLIER = await api('listSupplier');
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formSupplier(null)">+ Tambah supplier</button>`;
  $('#view').innerHTML = `<div class="card" style="overflow:auto"><table>
    <thead><tr><th>Nama</th><th>Kontak</th><th>Alamat</th><th>Status</th><th></th></tr></thead>
    <tbody>${SUPPLIER.length ? SUPPLIER.map(s => `<tr>
      <td><b>${esc(s.nama)}</b></td>
      <td class="mono muted">${esc(s.kontak) || '-'}</td>
      <td class="muted">${esc(s.alamat) || '-'}</td>
      <td><span class="pill ${s.status === 'aktif' ? 'p-ok' : 'p-mute'}">${esc(s.status)}</span></td>
      <td class="r"><button class="btn sm" onclick="formSupplierById('${s.id_supplier}')">Ubah</button></td></tr>`).join('')
      : '<tr><td colspan="5" class="muted">Belum ada supplier.</td></tr>'}</tbody></table></div>`;
}


export function formSupplierById(id) { formSupplier(SUPPLIER.find(s => s.id_supplier === id) || null); }

export function formSupplier(s) {
  s = s || {};
  openModal(`<h3 style="margin:0 0 14px">${s.id_supplier ? 'Ubah supplier' : 'Supplier baru'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama supplier<input id="sNama" value="${esc(s.nama || '')}"></label>
      <label class="f">Kontak (nomor HP atau telepon)<input id="sKontak" class="mono" inputmode="tel" value="${esc(s.kontak || '')}"></label>
      <label class="f">Alamat<input id="sAlamat" value="${esc(s.alamat || '')}"></label>
      <label class="f">Status<select id="sStatus">${['aktif','nonaktif'].map(x => `<option ${(s.status || 'aktif') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <div class="muted" style="font-size:12px">Supplier nonaktif tidak bisa dipilih di faktur baru, tetapi riwayat pembelian tetap tersimpan.</div>
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanSupplierUI('${s.id_supplier || ''}')">Simpan</button></div>`);
}

export async function simpanSupplierUI(id) {
  try {
    await api('simpanSupplier', { id_supplier: id, nama: $('#sNama').value, kontak: $('#sKontak').value,
      alamat: $('#sAlamat').value, status: $('#sStatus').value });
    closeModal();
    toast('Supplier disimpan.');
    halSupplier();
  } catch (e) { toast(e.message); }
}