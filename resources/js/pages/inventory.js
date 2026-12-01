import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halMutasi() {
  const bisaCatat = ['admin', 'supervisor'].includes(runtime.ME.role);
  runtime.$('#aksi').innerHTML = bisaCatat
    ? `<button class="btn" ${actionAttributes("click", [["formRusak",["rusak"]]])}>${runtime.svg(runtime.IKON_PERINGATAN)} Catat Rusak</button>
       <button class="btn" ${actionAttributes("click", [["formRusak",["retur"]]])}>Retur ke Supplier</button>
       <button class="btn pri" ${actionAttributes("click", [["formMulaiOpname",[]]])}>${runtime.svg(runtime.IKON_OPNAME)} Mulai Opname</button>`
    : '';
  runtime.$('#view').innerHTML = `
    <section class="card row-wrap" style="justify-content:space-between">
      <div class="tabs" role="tablist">
        ${[['mutasi', 'Riwayat Mutasi'], ['opname', 'Stok Opname'], ['rusak', 'Rusak & Kedaluwarsa']]
          .map(([k, l]) => `<button class="btn sm ${runtime.MUT_TAB === k ? 'pri' : ''}" role="tab" aria-selected="${runtime.MUT_TAB === k}" ${actionAttributes("click", [["gantiTabMutasi",[k]]])}>${l}</button>`).join('')}
      </div>
    </section>
    <div id="bannerOpname"></div>
    <div id="isiMutasi"></div>`;

  const ops = await runtime.api('listOpname');
  const menunggu = ops.find(o => o.status === 'menunggu_pemilik');
  runtime.$('#bannerOpname').innerHTML = menunggu
    ? `<div class="alert warn-alert" style="align-items:center">
         <div style="flex:1"><b>Opname ${runtime.esc(menunggu.id_opname)}</b> (${runtime.esc(menunggu.kategori || 'semua kategori')}) memiliki selisih di atas batas dan menunggu persetujuan Pemilik.</div>
         <button class="link" ${actionAttributes("click", [["bukaOpname",[menunggu.id_opname]]])}>Tinjau Opname</button>
       </div>`
    : '';
  await renderIsiMutasi();
}


export async function gantiTabMutasi(t) {
  runtime.MUT_TAB = t; runtime.OPN_AKTIF = null;
  await halMutasi();
}

export async function renderIsiMutasi() {
  const box = runtime.$('#isiMutasi');
  box.innerHTML = '<p class="muted">Memuat…</p>';
  try {
    if (runtime.MUT_TAB === 'mutasi') {
      const list = await runtime.api('listMutasi', runtime.MUT_FILTER, 200);
      box.innerHTML = `<section class="card flush">
        <div class="card-h">
          <div><b>Log Mutasi Stok (Immutable)</b>
            <div class="muted small">Setiap perubahan stok tercatat berurutan dengan saldo sebelum dan sesudah</div></div>
          <select style="width:auto" ${actionAttributes("change", [["setFilterMutasiDariInput",['@element']], ["renderIsiMutasi",[]]])} aria-label="Filter jenis mutasi">
            ${runtime.OPSI_FILTER.map(([v, l]) => `<option value="${v}" ${runtime.MUT_FILTER === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </div>
        ${tabelMutasi(list)}
      </section>`;
    } else if (runtime.MUT_TAB === 'opname') {
      if (runtime.OPN_AKTIF) return renderEditorOpname();
      const list = await runtime.api('listOpname');
      box.innerHTML = `<section class="card flush">
        <div class="card-h"><div><b>Daftar Stok Opname</b>
          <div class="muted small">Selisih di atas batas unit menunggu persetujuan Pemilik</div></div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Nomor</th><th>Tanggal</th><th>Kategori</th><th>Status</th><th class="r">Selisih Qty</th><th class="r">Selisih Nilai</th><th></th></tr></thead>
          <tbody>${list.length ? list.map(o => `<tr>
            <td class="mono">${runtime.esc(o.id_opname)}</td>
            <td>${runtime.tglTampil(o.tanggal)}</td>
            <td>${runtime.esc(o.kategori) || 'Semua'}</td>
            <td>${runtime.pillOpname(o.status)}</td>
            <td class="r fw">${runtime.fmtQty(o.total_selisih_qty)}</td>
            <td class="r">Rp${runtime.fmt(o.total_selisih_nilai)}</td>
            <td class="r"><button class="btn sm" ${actionAttributes("click", [["bukaOpname",[o.id_opname]]])}>Buka</button></td>
          </tr>`).join('') : '<tr><td colspan="7" class="muted">Belum ada stok opname.</td></tr>'}</tbody>
        </table></div></section>`;
    } else {
      const list = await runtime.api('listMutasi', 'rusak_kedaluwarsa', 200);
      box.innerHTML = `<section class="card flush">
        <div class="card-h"><div><b>Barang Rusak &amp; Kedaluwarsa</b>
          <div class="muted small">Dikeluarkan dari stok dan dicatat sebagai biaya kerugian barang</div></div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Waktu</th><th>Produk</th><th class="r">Qty</th><th>Keterangan</th><th>Petugas</th></tr></thead>
          <tbody>${list.length ? list.map(m => `<tr>
            <td class="small muted">${runtime.wktTampil(m.waktu)}</td>
            <td class="fw">${runtime.esc(m.produk)}</td>
            <td class="r bad fw">${runtime.fmtQty(m.qty)}</td>
            <td>${runtime.esc(m.keterangan) || '-'}</td>
            <td>${runtime.esc(m.petugas)}</td>
          </tr>`).join('') : '<tr><td colspan="5" class="muted">Belum ada catatan barang rusak.</td></tr>'}</tbody>
        </table></div></section>`;
    }
  } catch (e) { box.innerHTML = `<p class="bad">${runtime.esc(e.message)}</p>`; }
}

export function tabelMutasi(list) {
  return `<div class="table-wrap"><table>
    <thead><tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th class="r">Qty</th><th class="r">Sebelum</th><th class="r">Sesudah</th><th>Referensi</th><th>Petugas</th></tr></thead>
    <tbody>${list.length ? list.map(m => `<tr>
      <td class="small muted">${runtime.wktTampil(m.waktu)}</td>
      <td class="fw">${runtime.esc(m.produk)}</td>
      <td><span class="pill ${runtime.JENIS_PILL[m.jenis] || 'p-mute'}">${runtime.esc(m.jenis_label)}</span></td>
      <td class="r fw ${m.qty > 0 ? 'ok-text' : 'bad'}">${m.qty > 0 ? '+' : ''}${runtime.fmtQty(m.qty)}</td>
      <td class="r muted">${runtime.fmtQty(m.stok_sebelum)}</td>
      <td class="r">${runtime.fmtQty(m.stok_sesudah)}</td>
      <td class="mono small muted">${runtime.esc(m.referensi) || '-'}</td>
      <td>${runtime.esc(m.petugas)}</td>
    </tr>`).join('') : '<tr><td colspan="8" class="muted">Belum ada mutasi.</td></tr>'}</tbody>
  </table></div>`;
}

export function bukaOpname(id) { runtime.OPN_AKTIF = id; runtime.MUT_TAB = 'opname'; halMutasi(); }

export function kembaliOpname() { runtime.OPN_AKTIF = null; halMutasi(); }

export async function renderEditorOpname() {
  const o = await runtime.api('getOpname', runtime.OPN_AKTIF);
  runtime.OPN_DATA = o;
  const bisaIsi = o.status === 'draft' && ['admin', 'supervisor'].includes(runtime.ME.role);
  const bisaSetuju = o.status === 'menunggu_pemilik' && runtime.ME.role === 'pemilik';
  runtime.$('#isiMutasi').innerHTML = `<section class="card flush">
    <div class="card-h">
      <div class="row-wrap">
        <button class="btn sm" ${actionAttributes("click", [["kembaliOpname",[]]])}>← Daftar</button>
        <b class="mono">${runtime.esc(o.id_opname)}</b> ${runtime.pillOpname(o.status)}
        <span class="muted small">${runtime.tglTampil(o.tanggal)} · ${runtime.esc(o.kategori || 'Semua kategori')}</span>
      </div>
      <div class="row-end">
        ${bisaIsi ? `<button class="btn" ${actionAttributes("click", [["simpanFisikOpnameUI",[]]])}>Simpan Hitungan</button>
          <button class="btn pri" ${actionAttributes("click", [["finalisasiOpnameUI",[]]])}>Finalisasi</button>` : ''}
        ${bisaSetuju ? `<button class="btn pri" ${actionAttributes("click", [["setujuiOpnameUI",[]]])}>Setujui Selisih</button>` : ''}
      </div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Produk</th><th class="r">Stok Sistem</th><th class="r">Stok Fisik</th><th class="r">Selisih</th><th class="r">Nilai Selisih</th></tr></thead>
      <tbody>${o.detail.map(d => `<tr data-pid="${runtime.esc(d.id_produk)}">
        <td><div class="fw">${runtime.esc(d.nama)}</div><div class="muted small">${runtime.esc(d.kategori)} · ${runtime.esc(d.satuan)}</div></td>
        <td class="r">${runtime.fmtQty(d.stok_sistem)}</td>
        <td class="r">${bisaIsi
          ? `<input class="cell r fisik" inputmode="decimal" value="${d.stok_fisik === null ? '' : runtime.esc(String(d.stok_fisik))}" ${actionAttributes("input", [["hitungSelisihOpname",['@element']]])}>`
          : (d.stok_fisik === null ? '-' : runtime.fmtQty(d.stok_fisik))}</td>
        <td class="r fw selisih">${d.selisih === null ? '-' : runtime.fmtQty(d.selisih)}</td>
        <td class="r nilai">${d.selisih === null ? '-' : 'Rp' + runtime.fmt(Math.round(d.selisih * d.harga_modal))}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    <div class="row" style="padding:14px 16px;border-top:1px solid var(--line);background:var(--surface-low);flex-wrap:wrap;gap:12px">
      <span class="muted">Total selisih: <b>${runtime.fmtQty(o.total_selisih_qty)}</b> unit</span>
      <span class="muted">Nilai: <b>Rp${runtime.fmt(o.total_selisih_nilai)}</b></span>
    </div>
  </section>`;
}

export function hitungSelisihOpname(el) {
  const tr = el.closest('tr');
  const d = runtime.OPN_DATA.detail.find(x => x.id_produk === tr.dataset.pid);
  const v = el.value.trim() === '' ? null : runtime.dec(el.value);
  const sel = v === null ? null : v - d.stok_sistem;
  tr.querySelector('.selisih').textContent = sel === null ? '-' : runtime.fmtQty(sel);
  tr.querySelector('.nilai').textContent = sel === null ? '-' : 'Rp' + runtime.fmt(Math.round(sel * d.harga_modal));
}

export function kumpulFisik() {
  return [...document.querySelectorAll('#isiMutasi tr[data-pid]')].map(tr => {
    const v = tr.querySelector('.fisik').value.trim();
    return { id_produk: tr.dataset.pid, stok_fisik: v === '' ? '' : runtime.dec(v) };
  });
}

export async function simpanFisikOpnameUI() {
  try {
    await runtime.api('simpanOpnameFisik', runtime.OPN_AKTIF, kumpulFisik());
    runtime.toast('Hitungan disimpan.');
    renderEditorOpname();
  } catch (e) { runtime.toast(e.message); }
}

export async function finalisasiOpnameUI() {
  try {
    await runtime.api('simpanOpnameFisik', runtime.OPN_AKTIF, kumpulFisik());
    const r = await runtime.api('finalisasiOpname', runtime.OPN_AKTIF);
    runtime.toast(r.status === 'final'
      ? 'Opname difinalisasi dan stok disesuaikan.'
      : 'Ada selisih di atas batas. Menunggu persetujuan Pemilik.');
    halMutasi();
  } catch (e) { runtime.toast(e.message); }
}

export async function setujuiOpnameUI() {
  try {
    await runtime.api('setujuiOpname', runtime.OPN_AKTIF);
    runtime.toast('Selisih disetujui dan stok disesuaikan.');
    runtime.OPN_AKTIF = null;
    runtime.MUT_TAB = 'opname';
    halMutasi();
  } catch (e) { runtime.toast(e.message); }
}

export async function formMulaiOpname() {
  try {
    const kategori = await runtime.api('listKategori');
    runtime.openModal(`<h3 style="margin:0 0 14px">Mulai stok opname</h3>
      <div style="display:grid;gap:12px">
        <label class="f">Cakupan<select id="moKategori"><option value="">Semua kategori</option>${kategori.filter(k => k.status === 'aktif').map(k => `<option>${runtime.esc(k.nama)}</option>`).join('')}</select></label>
        <div class="muted small">Stok sistem diambil saat opname dibuat. Isi stok fisik sesuai hitungan di rak, lalu finalisasi.</div>
      </div>
      <div class="row-end" style="margin-top:16px">
        <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
        <button class="btn pri" ${actionAttributes("click", [["mulaiOpnameUI",[]]])}>Mulai</button>
      </div>`);
  } catch (e) { runtime.toast(e.message); }
}

export async function mulaiOpnameUI() {
  try {
    const id = await runtime.api('mulaiOpname', runtime.$('#moKategori').value);
    runtime.closeModal();
    runtime.OPN_AKTIF = id; runtime.MUT_TAB = 'opname';
    halMutasi();
  } catch (e) { runtime.toast(e.message); }
}

export async function formRusak(mode = 'rusak') {
  const retur = mode === 'retur';
  try {
    runtime.PRODUK = await runtime.api('listProduk');
    const aktif = runtime.PRODUK.filter(p => p.status === 'aktif' && p.stok > 0);
    runtime.openModal(`<h3 style="margin:0 0 14px">${retur ? 'Retur barang ke supplier' : 'Catat barang rusak / kedaluwarsa'}</h3>
      <div style="display:grid;gap:12px">
        <label class="f">Produk<select id="crProduk" ${actionAttributes("change", [["muatBatchRusak",[]]])}><option value="">Pilih produk</option>
          ${aktif.map(p => `<option value="${runtime.esc(p.id_produk)}" data-ada="${p.ada_kedaluwarsa ? 'ya' : 'tidak'}">${runtime.esc(p.nama)} (stok ${runtime.fmtQty(p.stok)} ${runtime.esc(p.satuan)})</option>`).join('')}
        </select></label>
        <div id="crBatchWrap"></div>
        <label class="f">Qty dikeluarkan<input id="crQty" inputmode="decimal"></label>
        <label class="f">${retur ? 'Keterangan retur' : 'Alasan'}<input id="crAlasan" placeholder="${retur ? 'Contoh: barang cacat, dikembalikan ke supplier' : 'Contoh: kedaluwarsa, kemasan rusak, pecah'}"></label>
      </div>
      <div class="row-end" style="margin-top:16px">
        <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
        <button class="btn pri" ${actionAttributes("click", [["simpanRusakUI",[mode]]])}>Simpan</button>
      </div>`);
  } catch (e) { runtime.toast(e.message); }
}

export async function simpanRusakUI(mode = 'rusak') {
  const retur = mode === 'retur';
  const sel = runtime.$('#crProduk');
  const opt = sel.selectedOptions[0];
  const batch = opt && opt.dataset.ada === 'ya' && runtime.$('#crBatch') ? runtime.$('#crBatch').value : '';
  try {
    await runtime.api(retur ? 'catatReturKeluar' : 'catatRusak', sel.value, batch, runtime.dec(runtime.$('#crQty').value), runtime.$('#crAlasan').value.trim());
    runtime.closeModal();
    runtime.toast(retur ? 'Retur ke supplier tercatat.' : 'Barang rusak tercatat.');
    runtime.MUT_TAB = 'rusak';
    halMutasi();
  } catch (e) { runtime.toast(e.message); }
}

export async function muatBatchRusak() {
  const opt = runtime.$('#crProduk').selectedOptions[0];
  const wrap = runtime.$('#crBatchWrap');
  wrap.innerHTML = '';
  if (!opt || !opt.value) return;
  if (opt.dataset.ada !== 'ya') { wrap.innerHTML = '<p class="muted small">Produk tanpa kedaluwarsa, tidak memakai batch.</p>'; return; }
  try {
    const list = await runtime.api('listBatchAktif', opt.value);
    wrap.innerHTML = list.length
      ? `<label class="f">Batch<select id="crBatch">${list.map(b => `<option value="${runtime.esc(b.id_batch)}">Kedaluwarsa ${runtime.tglTampil(b.tanggal_kedaluwarsa)} · sisa ${runtime.fmtQty(b.qty_sisa)}</option>`).join('')}</select></label>`
      : '<p class="bad small">Tidak ada batch aktif untuk produk ini.</p>';
  } catch (e) { runtime.toast(e.message); }
}