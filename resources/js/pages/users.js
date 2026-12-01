export async function halUsers() {
  DAFTAR_USER = await api('listUsers');
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formUser(null)">+ Tambah user</button>`;
  $('#view').innerHTML = `<div class="card flush"><div class="table-wrap"><table id="tblUser"></table></div></div>`;
  gambarUser();
}
