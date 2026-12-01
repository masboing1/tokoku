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
