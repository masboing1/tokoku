export async function halProduk() {
  const bisaKategori = ['admin', 'supervisor'].includes(ME.role);
  if (PRODUK_TAB === 'kategori' && !bisaKategori) PRODUK_TAB = 'produk';
  $('#view').innerHTML = `
    <section class="card row-wrap" style="justify-content:space-between">
      <div class="tabs">
        <button class="btn sm ${PRODUK_TAB === 'produk' ? 'pri' : ''}" onclick="gantiTabProduk('produk')">Produk &amp; Batch</button>
        ${bisaKategori ? `<button class="btn sm ${PRODUK_TAB === 'kategori' ? 'pri' : ''}" onclick="gantiTabProduk('kategori')">Kategori</button>` : ''}
      </div>
    </section>
    <div id="isiProduk"></div>`;
  if (PRODUK_TAB === 'kategori') return isiKategori();
  return isiProduk();
}
