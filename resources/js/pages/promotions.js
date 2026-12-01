import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halPromo() {
  runtime.PROMO_LIST = await runtime.api('listPromo');
  runtime.$('#aksi').innerHTML = `<button class="btn pri" ${actionAttributes("click", [["formPromo",[null]]])}>${runtime.svg(runtime.IKON_TAMBAH)} Buat Promo</button>`;
  runtime.$('#view').innerHTML = `
    <section class="card row-wrap" style="justify-content:space-between">
      <div class="row-wrap">
        <span style="color:var(--accent-text)">${runtime.svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>', 20)}</span>
        <span>Batas diskon manual kasir: <b>${runtime.TOKO.diskon_maks}%</b> (di atas batas wajib persetujuan supervisor). Promo berlaku otomatis lewat kode di kasir.</span>
      </div>
    </section>
    <section class="card flush">
      <div class="table-wrap"><table>
        <thead><tr><th>Kode</th><th>Nama Promo</th><th>Potongan</th><th>Cakupan</th><th class="r">Min. Belanja</th><th>Periode</th><th>Status</th><th></th></tr></thead>
        <tbody>${runtime.PROMO_LIST.length ? runtime.PROMO_LIST.map(p => `<tr>
          <td class="mono" style="color:var(--accent-text)">${runtime.esc(p.kode)}</td>
          <td class="fw">${runtime.esc(p.nama)}</td>
          <td>${p.jenis === 'persen' ? runtime.fmtQty(p.nilai) + '%' : 'Rp' + runtime.fmt(p.nilai)}</td>
          <td>${p.cakupan === 'struk' ? 'Struk' : (p.cakupan === 'produk' ? 'Produk: ' : 'Kategori: ') + runtime.esc(p.target_nama)}</td>
          <td class="r">Rp${runtime.fmt(p.min_belanja)}</td>
          <td class="small">${runtime.tglTampil(p.mulai)} – ${runtime.tglTampil(p.selesai)}</td>
          <td><span class="pill ${runtime.PILL_PROMO[p.status_tampil]}">${runtime.LABEL_PROMO[p.status_tampil]}</span></td>
          <td class="r"><button class="btn sm" ${actionAttributes("click", [["formPromoById",[p.id_promo]]])}>Ubah</button></td>
        </tr>`).join('') : '<tr><td colspan="8" class="muted">Belum ada promo.</td></tr>'}</tbody>
      </table></div>
    </section>`;
}


export function formPromoById(id) { formPromo(runtime.PROMO_LIST.find(p => p.id_promo === id) || null); }

export async function formPromo(p) {
  p = p || {};
  runtime.PROMO_EDIT = p;
  const [produk, kategori] = await Promise.all([runtime.api('listProduk'), runtime.api('listKategori')]);
  runtime.PROMO_OPSI = { produk: produk.filter(x => x.status === 'aktif'), kategori: kategori.filter(k => k.status === 'aktif') };
  runtime.openModal(`<h3 style="margin:0 0 14px">${p.id_promo ? 'Ubah promo' : 'Promo baru'}</h3>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <label class="f">Kode promo<input id="pKode" class="mono" value="${runtime.esc(p.kode || '')}" style="text-transform:uppercase"></label>
      <label class="f">Nama promo<input id="pNama" value="${runtime.esc(p.nama || '')}"></label>
      <label class="f">Jenis potongan<select id="pJenis"><option value="persen">Persen (%)</option><option value="nominal">Nominal (Rp)</option></select></label>
      <label class="f">Nilai<input id="pNilai" inputmode="decimal" value="${p.nilai ? runtime.esc(String(p.nilai)) : ''}"></label>
      <label class="f">Cakupan<select id="pCakupan" ${actionAttributes("change", [["opsiTarget",[]]])}><option value="struk">Struk</option><option value="produk">Produk</option><option value="kategori">Kategori</option></select></label>
      <label class="f">Sasaran<select id="pTarget"></select></label>
      <label class="f">Minimal belanja (Rp)<input id="pMin" inputmode="numeric" ${actionAttributes("input", [["rp",['@element']]])} value="${p.min_belanja ? runtime.fmt(p.min_belanja) : ''}"></label>
      <label class="f">Status<select id="pStatus"><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select></label>
      <label class="f">Mulai<input id="pMulai" type="date" value="${p.mulai || runtime.hariIni()}"></label>
      <label class="f">Selesai<input id="pSelesai" type="date" value="${p.selesai || ''}"></label>
    </div>
    <div class="muted small" style="margin-top:10px">Promo nonaktif tidak bisa dipakai kasir. Periode menentukan kapan promo aktif otomatis.</div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanPromoUI",[p.id_promo || '']]])}>Simpan</button>
    </div>`);
  runtime.$('#pJenis').value = p.jenis || 'persen';
  runtime.$('#pCakupan').value = p.cakupan || 'struk';
  runtime.$('#pStatus').value = p.status || 'aktif';
  opsiTarget();
}

export function opsiTarget() {
  const cakupan = runtime.$('#pCakupan').value;
  const sel = runtime.$('#pTarget');
  sel.disabled = cakupan === 'struk';
  if (cakupan === 'produk') {
    sel.innerHTML = '<option value="">Pilih produk</option>' + runtime.PROMO_OPSI.produk.map(x => `<option value="${runtime.esc(x.id_produk)}">${runtime.esc(x.nama)}</option>`).join('');
  } else if (cakupan === 'kategori') {
    sel.innerHTML = '<option value="">Pilih kategori</option>' + runtime.PROMO_OPSI.kategori.map(x => `<option value="${runtime.esc(x.nama)}">${runtime.esc(x.nama)}</option>`).join('');
  } else {
    sel.innerHTML = '<option value="">(seluruh struk)</option>';
  }
  if (runtime.PROMO_EDIT && runtime.PROMO_EDIT.target && cakupan === runtime.PROMO_EDIT.cakupan) {
    sel.value = cakupan === 'produk' ? runtime.PROMO_EDIT.target : runtime.PROMO_EDIT.target;
  }
}

export async function simpanPromoUI(id) {
  try {
    await runtime.api('simpanPromo', {
      id_promo: id,
      kode: runtime.$('#pKode').value,
      nama: runtime.$('#pNama').value,
      jenis: runtime.$('#pJenis').value,
      nilai: runtime.dec(runtime.$('#pNilai').value),
      cakupan: runtime.$('#pCakupan').value,
      target: runtime.$('#pTarget').value,
      min_belanja: runtime.num(runtime.$('#pMin').value),
      status: runtime.$('#pStatus').value,
      mulai: runtime.$('#pMulai').value,
      selesai: runtime.$('#pSelesai').value
    });
    runtime.closeModal();
    runtime.toast('Promo disimpan.');
    halPromo();
  } catch (e) { runtime.toast(e.message); }
}