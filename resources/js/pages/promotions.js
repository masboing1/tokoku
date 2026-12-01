export async function halPromo() {
  PROMO_LIST = await api('listPromo');
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formPromo(null)">${svg(IKON_TAMBAH)} Buat Promo</button>`;
  $('#view').innerHTML = `
    <section class="card row-wrap" style="justify-content:space-between">
      <div class="row-wrap">
        <span style="color:var(--accent-text)">${svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>', 20)}</span>
        <span>Batas diskon manual kasir: <b>${TOKO.diskon_maks}%</b> (di atas batas wajib persetujuan supervisor). Promo berlaku otomatis lewat kode di kasir.</span>
      </div>
    </section>
    <section class="card flush">
      <div class="table-wrap"><table>
        <thead><tr><th>Kode</th><th>Nama Promo</th><th>Potongan</th><th>Cakupan</th><th class="r">Min. Belanja</th><th>Periode</th><th>Status</th><th></th></tr></thead>
        <tbody>${PROMO_LIST.length ? PROMO_LIST.map(p => `<tr>
          <td class="mono" style="color:var(--accent-text)">${esc(p.kode)}</td>
          <td class="fw">${esc(p.nama)}</td>
          <td>${p.jenis === 'persen' ? fmtQty(p.nilai) + '%' : 'Rp' + fmt(p.nilai)}</td>
          <td>${p.cakupan === 'struk' ? 'Struk' : (p.cakupan === 'produk' ? 'Produk: ' : 'Kategori: ') + esc(p.target_nama)}</td>
          <td class="r">Rp${fmt(p.min_belanja)}</td>
          <td class="small">${tglTampil(p.mulai)} – ${tglTampil(p.selesai)}</td>
          <td><span class="pill ${PILL_PROMO[p.status_tampil]}">${LABEL_PROMO[p.status_tampil]}</span></td>
          <td class="r"><button class="btn sm" onclick="formPromoById('${esc(p.id_promo)}')">Ubah</button></td>
        </tr>`).join('') : '<tr><td colspan="8" class="muted">Belum ada promo.</td></tr>'}</tbody>
      </table></div>
    </section>`;
}


export function formPromoById(id) { formPromo(PROMO_LIST.find(p => p.id_promo === id) || null); }

export async function formPromo(p) {
  p = p || {};
  PROMO_EDIT = p;
  const [produk, kategori] = await Promise.all([api('listProduk'), api('listKategori')]);
  PROMO_OPSI = { produk: produk.filter(x => x.status === 'aktif'), kategori: kategori.filter(k => k.status === 'aktif') };
  openModal(`<h3 style="margin:0 0 14px">${p.id_promo ? 'Ubah promo' : 'Promo baru'}</h3>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <label class="f">Kode promo<input id="pKode" class="mono" value="${esc(p.kode || '')}" style="text-transform:uppercase"></label>
      <label class="f">Nama promo<input id="pNama" value="${esc(p.nama || '')}"></label>
      <label class="f">Jenis potongan<select id="pJenis"><option value="persen">Persen (%)</option><option value="nominal">Nominal (Rp)</option></select></label>
      <label class="f">Nilai<input id="pNilai" inputmode="decimal" value="${p.nilai ? esc(String(p.nilai)) : ''}"></label>
      <label class="f">Cakupan<select id="pCakupan" onchange="opsiTarget()"><option value="struk">Struk</option><option value="produk">Produk</option><option value="kategori">Kategori</option></select></label>
      <label class="f">Sasaran<select id="pTarget"></select></label>
      <label class="f">Minimal belanja (Rp)<input id="pMin" inputmode="numeric" oninput="rp(this)" value="${p.min_belanja ? fmt(p.min_belanja) : ''}"></label>
      <label class="f">Status<select id="pStatus"><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select></label>
      <label class="f">Mulai<input id="pMulai" type="date" value="${p.mulai || hariIni()}"></label>
      <label class="f">Selesai<input id="pSelesai" type="date" value="${p.selesai || ''}"></label>
    </div>
    <div class="muted small" style="margin-top:10px">Promo nonaktif tidak bisa dipakai kasir. Periode menentukan kapan promo aktif otomatis.</div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanPromoUI('${esc(p.id_promo || '')}')">Simpan</button>
    </div>`);
  $('#pJenis').value = p.jenis || 'persen';
  $('#pCakupan').value = p.cakupan || 'struk';
  $('#pStatus').value = p.status || 'aktif';
  opsiTarget();
}

export function opsiTarget() {
  const cakupan = $('#pCakupan').value;
  const sel = $('#pTarget');
  sel.disabled = cakupan === 'struk';
  if (cakupan === 'produk') {
    sel.innerHTML = '<option value="">Pilih produk</option>' + PROMO_OPSI.produk.map(x => `<option value="${esc(x.id_produk)}">${esc(x.nama)}</option>`).join('');
  } else if (cakupan === 'kategori') {
    sel.innerHTML = '<option value="">Pilih kategori</option>' + PROMO_OPSI.kategori.map(x => `<option value="${esc(x.nama)}">${esc(x.nama)}</option>`).join('');
  } else {
    sel.innerHTML = '<option value="">(seluruh struk)</option>';
  }
  if (PROMO_EDIT && PROMO_EDIT.target && cakupan === PROMO_EDIT.cakupan) {
    sel.value = cakupan === 'produk' ? PROMO_EDIT.target : PROMO_EDIT.target;
  }
}

export async function simpanPromoUI(id) {
  try {
    await api('simpanPromo', {
      id_promo: id,
      kode: $('#pKode').value,
      nama: $('#pNama').value,
      jenis: $('#pJenis').value,
      nilai: dec($('#pNilai').value),
      cakupan: $('#pCakupan').value,
      target: $('#pTarget').value,
      min_belanja: num($('#pMin').value),
      status: $('#pStatus').value,
      mulai: $('#pMulai').value,
      selesai: $('#pSelesai').value
    });
    closeModal();
    toast('Promo disimpan.');
    halPromo();
  } catch (e) { toast(e.message); }
}