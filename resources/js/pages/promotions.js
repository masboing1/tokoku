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
