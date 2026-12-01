export async function halPelanggan() {
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formPelanggan(null)">+ Tambah pelanggan</button>`;
  $('#view').innerHTML = `<div class="card">
    <input id="cariPel" placeholder="Cari nama atau nomor HP" style="max-width:360px;margin-bottom:12px" oninput="clearTimeout(_cariPel);_cariPel=setTimeout(cariPelangganList,300)">
    <div style="overflow:auto"><table id="tblPel"></table></div></div>`;
  await cariPelangganList();
}


export async function cariPelangganList() {
  PELANGGAN = await api('listPelanggan', $('#cariPel').value.trim());
  const bisaUbah = ME.role === 'admin';
  $('#tblPel').innerHTML = `<thead><tr><th>Nama</th><th>No. HP</th><th class="r">Poin</th><th class="r">Total belanja</th><th>Terakhir belanja</th><th></th></tr></thead>
    <tbody>${PELANGGAN.length ? PELANGGAN.map(p => `<tr>
      <td><b>${esc(p.nama)}</b></td>
      <td class="mono">${esc(p.no_hp) || '-'}</td>
      <td class="r">${fmt(p.poin)}</td>
      <td class="r">Rp${fmt(p.total_belanja)}</td>
      <td>${tglTampil(p.terakhir_belanja)}</td>
      <td class="r">${bisaUbah ? `<button class="btn sm" onclick="formPelangganById('${p.id_pelanggan}')">Ubah</button>` : ''}</td></tr>`).join('')
      : '<tr><td colspan="6" class="muted">Belum ada pelanggan.</td></tr>'}</tbody>`;
}

export function formPelangganById(id) { formPelanggan(PELANGGAN.find(p => p.id_pelanggan === id) || null); }

export function formPelanggan(p) {
  p = p || {};
  openModal(`<h3 style="margin:0 0 14px">${p.id_pelanggan ? 'Ubah pelanggan' : 'Pelanggan baru'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama<input id="pNama" value="${esc(p.nama || '')}"></label>
      <label class="f">Nomor HP<input id="pHp" class="mono" inputmode="tel" value="${esc(p.no_hp || '')}"></label>
      ${p.id_pelanggan ? '<div class="muted" style="font-size:12px">Poin tidak bisa diubah dari sini. Poin berubah otomatis saat transaksi.</div>' : ''}
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanPelangganUI('${p.id_pelanggan || ''}')">Simpan</button></div>`);
}

export async function simpanPelangganUI(id) {
  try {
    await api('simpanPelanggan', { id_pelanggan: id, nama: $('#pNama').value, no_hp: $('#pHp').value });
    closeModal();
    toast('Pelanggan disimpan.');
    cariPelangganList();
  } catch (e) { toast(e.message); }
}