export async function halPelanggan() {
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formPelanggan(null)">+ Tambah pelanggan</button>`;
  $('#view').innerHTML = `<div class="card">
    <input id="cariPel" placeholder="Cari nama atau nomor HP" style="max-width:360px;margin-bottom:12px" oninput="clearTimeout(_cariPel);_cariPel=setTimeout(cariPelangganList,300)">
    <div style="overflow:auto"><table id="tblPel"></table></div></div>`;
  await cariPelangganList();
}
