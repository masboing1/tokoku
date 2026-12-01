export async function halUsers() {
  DAFTAR_USER = await api('listUsers');
  $('#aksi').innerHTML = `<button class="btn pri" onclick="formUser(null)">+ Tambah user</button>`;
  $('#view').innerHTML = `<div class="card flush"><div class="table-wrap"><table id="tblUser"></table></div></div>`;
  gambarUser();
}


export function avatarUser(u) {
  return u.foto_url
    ? `<img src="${esc(u.foto_url)}" alt="" style="width:32px;height:32px;border-radius:50%;object-fit:cover">`
    : `<span class="av" style="width:32px;height:32px;font-size:11px;cursor:default">${esc(inisial(u.nama))}</span>`;
}

export function gambarUser() {
  const pill = s => `<span class="pill ${s === 'aktif' ? 'p-ok' : 'p-mute'}">${s === 'aktif' ? 'Aktif' : 'Nonaktif'}</span>`;
  $('#tblUser').innerHTML = `<thead><tr>
      <th>User</th><th>Username</th><th>Role</th><th>Status</th><th>Dibuat</th><th></th></tr></thead>
    <tbody>${DAFTAR_USER.map(u => {
      const diriSendiri = u.id_user === PROFIL.id_user;
      return `<tr>
        <td><div class="row-wrap" style="gap:10px">${avatarUser(u)}<div>
          <div class="fw">${esc(u.nama)}${diriSendiri ? ' <span class="muted small">(Anda)</span>' : ''}</div>
          ${u.wajib_ganti ? '<div class="small" style="color:var(--warn)">Password sementara</div>' : ''}
        </div></div></td>
        <td class="mono">${esc(u.username)}</td>
        <td>${esc(ROLE[u.role] || u.role)}</td>
        <td>${pill(u.status)}</td>
        <td class="small muted">${tglTampil(String(u.dibuat_pada).slice(0, 10))}</td>
        <td class="r" style="white-space:nowrap">
          <button class="btn sm" onclick="formUserById('${u.id_user}')">Ubah</button>
          ${diriSendiri ? '' : `<button class="btn sm" onclick="resetPasswordUI('${u.id_user}')">Reset password</button>`}
          <button class="btn sm" onclick="fotoUserUI('${u.id_user}')">Foto</button>
          ${diriSendiri ? '' : `<button class="btn sm" style="color:${u.status === 'aktif' ? 'var(--bad)' : 'var(--ok)'}" onclick="konfirmasiStatusUser('${u.id_user}')">${u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button>`}
        </td>
      </tr>`;
    }).join('')}</tbody>`;
}

export function formUserById(id) { formUser(DAFTAR_USER.find(u => u.id_user === id) || null); }

export function formUser(u) {
  u = u || {};
  const baru = !u.id_user;
  openModal(`<h3 style="margin:0 0 14px">${baru ? 'User baru' : 'Ubah user'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama<input id="uNama" value="${esc(u.nama || '')}"></label>
      <label class="f">Username (huruf kecil, angka, titik, garis bawah)<input id="uUsername" class="mono" value="${esc(u.username || '')}"></label>
      <label class="f">Role<select id="uRole">${ROLE_OPSI.map(r => `<option value="${r}" ${(u.role || 'kasir') === r ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label>
      ${baru ? `<label class="f">Password sementara (minimal 6 karakter)<input id="uPassword" type="text" autocomplete="off"></label>
        <div class="muted small">User wajib mengganti password ini saat pertama masuk.</div>` : ''}
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanUserUI('${u.id_user || ''}')">Simpan</button>
    </div>`);
}

export async function simpanUserUI(id) {
  try {
    await api('simpanUser', {
      id_user: id, nama: $('#uNama').value, username: $('#uUsername').value, role: $('#uRole').value,
      password: $('#uPassword') ? $('#uPassword').value : ''
    });
    closeModal();
    toast('User disimpan.');
    halUsers();
  } catch (e) { toast(e.message); }
}

export function resetPasswordUI(id) {
  const u = DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  openModal(`<h3 style="margin:0 0 10px">Reset password ${esc(u.nama)}</h3>
    <p class="muted small" style="margin:0 0 12px">Password lama tidak bisa dilihat lagi. Beri password sementara dan sampaikan ke user. Sesi user yang sedang aktif langsung dihentikan.</p>
    <label class="f">Password sementara (minimal 6 karakter)<input id="rpBaru" type="text" autocomplete="off"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="resetPasswordSimpan('${id}')">Reset</button>
    </div>`);
}

export async function resetPasswordSimpan(id) {
  try {
    await api('resetPasswordUser', id, $('#rpBaru').value);
    closeModal();
    toast('Password sementara disimpan.');
    halUsers();
  } catch (e) { toast(e.message); }
}

export function konfirmasiStatusUser(id) {
  const u = DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  const aktifkan = u.status !== 'aktif';
  openModal(`<h3 style="margin:0 0 10px">${aktifkan ? 'Aktifkan' : 'Nonaktifkan'} user?</h3>
    <p>${esc(u.nama)} (${esc(u.username)}) ${aktifkan
      ? 'akan bisa masuk lagi.'
      : 'tidak bisa masuk lagi. Sesi yang sedang berjalan langsung dihentikan. Riwayat transaksinya tetap tersimpan.'}</p>
    <div class="row-end" style="margin-top:14px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" style="${aktifkan ? '' : 'background:var(--bad);border-color:var(--bad)'}"
        onclick="ubahStatusUI('${id}','${aktifkan ? 'aktif' : 'nonaktif'}')">${aktifkan ? 'Aktifkan' : 'Nonaktifkan'}</button>
    </div>`);
}

export async function ubahStatusUI(id, status) {
  try {
    await api('ubahStatusUser', id, status);
    closeModal();
    toast('Status user diubah.');
    halUsers();
  } catch (e) { toast(e.message); }
}

export function fotoUserUI(id) {
  const u = DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  FOTO_BARU = null;
  FOTO_USER_ID = id;
  openModal(`<h3 style="margin:0 0 14px">Foto ${esc(u.nama)}</h3>
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px">
      <div id="fotoPratinjau" class="av" style="width:72px;height:72px;font-size:22px;cursor:default">${u.foto_url
        ? `<img src="${esc(u.foto_url)}" alt="">` : esc(inisial(u.nama))}</div>
      <div class="muted small">${esc(ROLE[u.role] || u.role)} · ${esc(u.username)}</div>
    </div>
    <label class="f">Pilih foto (PNG atau JPG, maksimal 500 KB)<input type="file" accept="image/png,image/jpeg" onchange="pilihBerkas(this,'foto')"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanFotoUserUI()">Simpan foto</button>
    </div>`);
}

export async function simpanFotoUserUI() {
  if (!FOTO_BARU) return toast('Pilih foto dulu.');
  try {
    const url = await api('uploadFotoProfil', FOTO_BARU.base64, FOTO_BARU.mime, FOTO_USER_ID);
    // Jika yang diganti fotonya sendiri, avatar di sidebar ikut diperbarui
    if (FOTO_USER_ID === PROFIL.id_user) {
      PROFIL.foto_url = url;
      terapkanAvatar();
    }
    FOTO_BARU = null;
    closeModal();
    toast('Foto diperbarui.');
    halUsers();
  } catch (e) { toast(e.message); }
}