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
