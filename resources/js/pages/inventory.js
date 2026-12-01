export async function halMutasi() {
  const bisaCatat = ['admin', 'supervisor'].includes(ME.role);
  $('#aksi').innerHTML = bisaCatat
    ? `<button class="btn" onclick="formRusak('rusak')">${svg(IKON_PERINGATAN)} Catat Rusak</button>
       <button class="btn" onclick="formRusak('retur')">Retur ke Supplier</button>
       <button class="btn pri" onclick="formMulaiOpname()">${svg(IKON_OPNAME)} Mulai Opname</button>`
    : '';
  $('#view').innerHTML = `
    <section class="card row-wrap" style="justify-content:space-between">
      <div class="tabs" role="tablist">
        ${[['mutasi', 'Riwayat Mutasi'], ['opname', 'Stok Opname'], ['rusak', 'Rusak & Kedaluwarsa']]
          .map(([k, l]) => `<button class="btn sm ${MUT_TAB === k ? 'pri' : ''}" role="tab" aria-selected="${MUT_TAB === k}" onclick="gantiTabMutasi('${k}')">${l}</button>`).join('')}
      </div>
    </section>
    <div id="bannerOpname"></div>
    <div id="isiMutasi"></div>`;

  const ops = await api('listOpname');
  const menunggu = ops.find(o => o.status === 'menunggu_pemilik');
  $('#bannerOpname').innerHTML = menunggu
    ? `<div class="alert warn-alert" style="align-items:center">
         <div style="flex:1"><b>Opname ${esc(menunggu.id_opname)}</b> (${esc(menunggu.kategori || 'semua kategori')}) memiliki selisih di atas batas dan menunggu persetujuan Pemilik.</div>
         <button class="link" onclick="bukaOpname('${esc(menunggu.id_opname)}')">Tinjau Opname</button>
       </div>`
    : '';
  await renderIsiMutasi();
}


export async function gantiTabMutasi(t) {
  MUT_TAB = t; OPN_AKTIF = null;
  await halMutasi();
}

export async function renderIsiMutasi() {
  const box = $('#isiMutasi');
  box.innerHTML = '<p class="muted">Memuat…</p>';
  try {
    if (MUT_TAB === 'mutasi') {
      const list = await api('listMutasi', MUT_FILTER, 200);
      box.innerHTML = `<section class="card flush">
        <div class="card-h">
          <div><b>Log Mutasi Stok (Immutable)</b>
            <div class="muted small">Setiap perubahan stok tercatat berurutan dengan saldo sebelum dan sesudah</div></div>
          <select style="width:auto" onchange="MUT_FILTER=this.value;renderIsiMutasi()" aria-label="Filter jenis mutasi">
            ${OPSI_FILTER.map(([v, l]) => `<option value="${v}" ${MUT_FILTER === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </div>
        ${tabelMutasi(list)}
      </section>`;
    } else if (MUT_TAB === 'opname') {
      if (OPN_AKTIF) return renderEditorOpname();
      const list = await api('listOpname');
      box.innerHTML = `<section class="card flush">
        <div class="card-h"><div><b>Daftar Stok Opname</b>
          <div class="muted small">Selisih di atas batas unit menunggu persetujuan Pemilik</div></div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Nomor</th><th>Tanggal</th><th>Kategori</th><th>Status</th><th class="r">Selisih Qty</th><th class="r">Selisih Nilai</th><th></th></tr></thead>
          <tbody>${list.length ? list.map(o => `<tr>
            <td class="mono">${esc(o.id_opname)}</td>
            <td>${tglTampil(o.tanggal)}</td>
            <td>${esc(o.kategori) || 'Semua'}</td>
            <td>${pillOpname(o.status)}</td>
            <td class="r fw">${fmtQty(o.total_selisih_qty)}</td>
            <td class="r">Rp${fmt(o.total_selisih_nilai)}</td>
            <td class="r"><button class="btn sm" onclick="bukaOpname('${esc(o.id_opname)}')">Buka</button></td>
          </tr>`).join('') : '<tr><td colspan="7" class="muted">Belum ada stok opname.</td></tr>'}</tbody>
        </table></div></section>`;
    } else {
      const list = await api('listMutasi', 'rusak_kedaluwarsa', 200);
      box.innerHTML = `<section class="card flush">
        <div class="card-h"><div><b>Barang Rusak &amp; Kedaluwarsa</b>
          <div class="muted small">Dikeluarkan dari stok dan dicatat sebagai biaya kerugian barang</div></div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Waktu</th><th>Produk</th><th class="r">Qty</th><th>Keterangan</th><th>Petugas</th></tr></thead>
          <tbody>${list.length ? list.map(m => `<tr>
            <td class="small muted">${wktTampil(m.waktu)}</td>
            <td class="fw">${esc(m.produk)}</td>
            <td class="r bad fw">${fmtQty(m.qty)}</td>
            <td>${esc(m.keterangan) || '-'}</td>
            <td>${esc(m.petugas)}</td>
          </tr>`).join('') : '<tr><td colspan="5" class="muted">Belum ada catatan barang rusak.</td></tr>'}</tbody>
        </table></div></section>`;
    }
  } catch (e) { box.innerHTML = `<p class="bad">${esc(e.message)}</p>`; }
}

export function tabelMutasi(list) {
  return `<div class="table-wrap"><table>
    <thead><tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th class="r">Qty</th><th class="r">Sebelum</th><th class="r">Sesudah</th><th>Referensi</th><th>Petugas</th></tr></thead>
    <tbody>${list.length ? list.map(m => `<tr>
      <td class="small muted">${wktTampil(m.waktu)}</td>
      <td class="fw">${esc(m.produk)}</td>
      <td><span class="pill ${JENIS_PILL[m.jenis] || 'p-mute'}">${esc(m.jenis_label)}</span></td>
      <td class="r fw ${m.qty > 0 ? 'ok-text' : 'bad'}">${m.qty > 0 ? '+' : ''}${fmtQty(m.qty)}</td>
      <td class="r muted">${fmtQty(m.stok_sebelum)}</td>
      <td class="r">${fmtQty(m.stok_sesudah)}</td>
      <td class="mono small muted">${esc(m.referensi) || '-'}</td>
      <td>${esc(m.petugas)}</td>
    </tr>`).join('') : '<tr><td colspan="8" class="muted">Belum ada mutasi.</td></tr>'}</tbody>
  </table></div>`;
}

export function bukaOpname(id) { OPN_AKTIF = id; MUT_TAB = 'opname'; halMutasi(); }

export function kembaliOpname() { OPN_AKTIF = null; halMutasi(); }

export async function renderEditorOpname() {
  const o = await api('getOpname', OPN_AKTIF);
  OPN_DATA = o;
  const bisaIsi = o.status === 'draft' && ['admin', 'supervisor'].includes(ME.role);
  const bisaSetuju = o.status === 'menunggu_pemilik' && ME.role === 'pemilik';
  $('#isiMutasi').innerHTML = `<section class="card flush">
    <div class="card-h">
      <div class="row-wrap">
        <button class="btn sm" onclick="kembaliOpname()">← Daftar</button>
        <b class="mono">${esc(o.id_opname)}</b> ${pillOpname(o.status)}
        <span class="muted small">${tglTampil(o.tanggal)} · ${esc(o.kategori || 'Semua kategori')}</span>
      </div>
      <div class="row-end">
        ${bisaIsi ? `<button class="btn" onclick="simpanFisikOpnameUI()">Simpan Hitungan</button>
          <button class="btn pri" onclick="finalisasiOpnameUI()">Finalisasi</button>` : ''}
        ${bisaSetuju ? `<button class="btn pri" onclick="setujuiOpnameUI()">Setujui Selisih</button>` : ''}
      </div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Produk</th><th class="r">Stok Sistem</th><th class="r">Stok Fisik</th><th class="r">Selisih</th><th class="r">Nilai Selisih</th></tr></thead>
      <tbody>${o.detail.map(d => `<tr data-pid="${esc(d.id_produk)}">
        <td><div class="fw">${esc(d.nama)}</div><div class="muted small">${esc(d.kategori)} · ${esc(d.satuan)}</div></td>
        <td class="r">${fmtQty(d.stok_sistem)}</td>
        <td class="r">${bisaIsi
          ? `<input class="cell r fisik" inputmode="decimal" value="${d.stok_fisik === null ? '' : esc(String(d.stok_fisik))}" oninput="hitungSelisihOpname(this)">`
          : (d.stok_fisik === null ? '-' : fmtQty(d.stok_fisik))}</td>
        <td class="r fw selisih">${d.selisih === null ? '-' : fmtQty(d.selisih)}</td>
        <td class="r nilai">${d.selisih === null ? '-' : 'Rp' + fmt(Math.round(d.selisih * d.harga_modal))}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    <div class="row" style="padding:14px 16px;border-top:1px solid var(--line);background:var(--surface-low);flex-wrap:wrap;gap:12px">
      <span class="muted">Total selisih: <b>${fmtQty(o.total_selisih_qty)}</b> unit</span>
      <span class="muted">Nilai: <b>Rp${fmt(o.total_selisih_nilai)}</b></span>
    </div>
  </section>`;
}

export function hitungSelisihOpname(el) {
  const tr = el.closest('tr');
  const d = OPN_DATA.detail.find(x => x.id_produk === tr.dataset.pid);
  const v = el.value.trim() === '' ? null : dec(el.value);
  const sel = v === null ? null : v - d.stok_sistem;
  tr.querySelector('.selisih').textContent = sel === null ? '-' : fmtQty(sel);
  tr.querySelector('.nilai').textContent = sel === null ? '-' : 'Rp' + fmt(Math.round(sel * d.harga_modal));
}

export function kumpulFisik() {
  return [...document.querySelectorAll('#isiMutasi tr[data-pid]')].map(tr => {
    const v = tr.querySelector('.fisik').value.trim();
    return { id_produk: tr.dataset.pid, stok_fisik: v === '' ? '' : dec(v) };
  });
}

export async function simpanFisikOpnameUI() {
  try {
    await api('simpanOpnameFisik', OPN_AKTIF, kumpulFisik());
    toast('Hitungan disimpan.');
    renderEditorOpname();
  } catch (e) { toast(e.message); }
}

export async function finalisasiOpnameUI() {
  try {
    await api('simpanOpnameFisik', OPN_AKTIF, kumpulFisik());
    const r = await api('finalisasiOpname', OPN_AKTIF);
    toast(r.status === 'final'
      ? 'Opname difinalisasi dan stok disesuaikan.'
      : 'Ada selisih di atas batas. Menunggu persetujuan Pemilik.');
    halMutasi();
  } catch (e) { toast(e.message); }
}

export async function setujuiOpnameUI() {
  try {
    await api('setujuiOpname', OPN_AKTIF);
    toast('Selisih disetujui dan stok disesuaikan.');
    OPN_AKTIF = null;
    MUT_TAB = 'opname';
    halMutasi();
  } catch (e) { toast(e.message); }
}

export async function formMulaiOpname() {
  try {
    const kategori = await api('listKategori');
    openModal(`<h3 style="margin:0 0 14px">Mulai stok opname</h3>
      <div style="display:grid;gap:12px">
        <label class="f">Cakupan<select id="moKategori"><option value="">Semua kategori</option>${kategori.filter(k => k.status === 'aktif').map(k => `<option>${esc(k.nama)}</option>`).join('')}</select></label>
        <div class="muted small">Stok sistem diambil saat opname dibuat. Isi stok fisik sesuai hitungan di rak, lalu finalisasi.</div>
      </div>
      <div class="row-end" style="margin-top:16px">
        <button class="btn" onclick="closeModal()">Batal</button>
        <button class="btn pri" onclick="mulaiOpnameUI()">Mulai</button>
      </div>`);
  } catch (e) { toast(e.message); }
}

export async function mulaiOpnameUI() {
  try {
    const id = await api('mulaiOpname', $('#moKategori').value);
    closeModal();
    OPN_AKTIF = id; MUT_TAB = 'opname';
    halMutasi();
  } catch (e) { toast(e.message); }
}

export async function formRusak(mode = 'rusak') {
  const retur = mode === 'retur';
  try {
    PRODUK = await api('listProduk');
    const aktif = PRODUK.filter(p => p.status === 'aktif' && p.stok > 0);
    openModal(`<h3 style="margin:0 0 14px">${retur ? 'Retur barang ke supplier' : 'Catat barang rusak / kedaluwarsa'}</h3>
      <div style="display:grid;gap:12px">
        <label class="f">Produk<select id="crProduk" onchange="muatBatchRusak()"><option value="">Pilih produk</option>
          ${aktif.map(p => `<option value="${esc(p.id_produk)}" data-ada="${p.ada_kedaluwarsa ? 'ya' : 'tidak'}">${esc(p.nama)} (stok ${fmtQty(p.stok)} ${esc(p.satuan)})</option>`).join('')}
        </select></label>
        <div id="crBatchWrap"></div>
        <label class="f">Qty dikeluarkan<input id="crQty" inputmode="decimal"></label>
        <label class="f">${retur ? 'Keterangan retur' : 'Alasan'}<input id="crAlasan" placeholder="${retur ? 'Contoh: barang cacat, dikembalikan ke supplier' : 'Contoh: kedaluwarsa, kemasan rusak, pecah'}"></label>
      </div>
      <div class="row-end" style="margin-top:16px">
        <button class="btn" onclick="closeModal()">Batal</button>
        <button class="btn pri" onclick="simpanRusakUI('${mode}')">Simpan</button>
      </div>`);
  } catch (e) { toast(e.message); }
}

export async function simpanRusakUI(mode = 'rusak') {
  const retur = mode === 'retur';
  const sel = $('#crProduk');
  const opt = sel.selectedOptions[0];
  const batch = opt && opt.dataset.ada === 'ya' && $('#crBatch') ? $('#crBatch').value : '';
  try {
    await api(retur ? 'catatReturKeluar' : 'catatRusak', sel.value, batch, dec($('#crQty').value), $('#crAlasan').value.trim());
    closeModal();
    toast(retur ? 'Retur ke supplier tercatat.' : 'Barang rusak tercatat.');
    MUT_TAB = 'rusak';
    halMutasi();
  } catch (e) { toast(e.message); }
}

export async function muatBatchRusak() {
  const opt = $('#crProduk').selectedOptions[0];
  const wrap = $('#crBatchWrap');
  wrap.innerHTML = '';
  if (!opt || !opt.value) return;
  if (opt.dataset.ada !== 'ya') { wrap.innerHTML = '<p class="muted small">Produk tanpa kedaluwarsa, tidak memakai batch.</p>'; return; }
  try {
    const list = await api('listBatchAktif', opt.value);
    wrap.innerHTML = list.length
      ? `<label class="f">Batch<select id="crBatch">${list.map(b => `<option value="${esc(b.id_batch)}">Kedaluwarsa ${tglTampil(b.tanggal_kedaluwarsa)} · sisa ${fmtQty(b.qty_sisa)}</option>`).join('')}</select></label>`
      : '<p class="bad small">Tidak ada batch aktif untuk produk ini.</p>';
  } catch (e) { toast(e.message); }
}