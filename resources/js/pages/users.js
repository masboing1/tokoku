import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
import { bukaDialogHapus } from '../core/delete-dialog.js';
export async function halUsers() {
  runtime.DAFTAR_USER = await runtime.api('listUsers');
  runtime.$('#aksi').innerHTML = `<button class="btn pri" ${actionAttributes("click", [["formUser",[null]]])}>+ Tambah user</button>`;
  runtime.$('#view').innerHTML = `<div class="card flush"><div class="table-wrap"><table id="tblUser"></table></div></div>`;
  gambarUser();
}


export function avatarUser(u) {
  return u.foto_url
    ? `<img src="${runtime.esc(u.foto_url)}" alt="" style="width:32px;height:32px;border-radius:50%;object-fit:cover">`
    : `<span class="av" style="width:32px;height:32px;font-size:11px;cursor:default">${runtime.esc(runtime.inisial(u.nama))}</span>`;
}

export function gambarUser() {
  const pill = s => `<span class="pill ${s === 'aktif' ? 'p-ok' : 'p-mute'}">${s === 'aktif' ? 'Aktif' : 'Nonaktif'}</span>`;
  runtime.$('#tblUser').innerHTML = `<thead><tr>
      <th>User</th><th>Username</th><th>Role</th><th>Status</th><th>Dibuat</th><th></th></tr></thead>
    <tbody>${runtime.DAFTAR_USER.map(u => {
      const diriSendiri = u.id_user === runtime.PROFIL.id_user;
      return `<tr>
        <td><div class="row-wrap" style="gap:10px">${avatarUser(u)}<div>
          <div class="fw">${runtime.esc(u.nama)}${diriSendiri ? ' <span class="muted small">(Anda)</span>' : ''}</div>
          ${u.wajib_ganti ? '<div class="small" style="color:var(--warn)">Password sementara</div>' : ''}
        </div></div></td>
        <td class="mono">${runtime.esc(u.username)}</td>
        <td>${runtime.esc(runtime.ROLE[u.role] || u.role)}</td>
        <td>${pill(u.status)}</td>
        <td class="small muted">${runtime.tglTampil(String(u.dibuat_pada).slice(0, 10))}</td>
        <td class="r" style="white-space:nowrap"><div class="delete-row-actions">
          <button class="btn sm" ${actionAttributes("click", [["formUserById",[u.id_user]]])}>Ubah</button>
          ${diriSendiri ? '' : `<button class="btn sm" ${actionAttributes("click", [["resetPasswordUI",[u.id_user]]])}>Reset password</button>`}
          <button class="btn sm" ${actionAttributes("click", [["fotoUserUI",[u.id_user]]])}>Foto</button>
          ${diriSendiri ? '' : `<button class="btn sm" style="color:${u.status === 'aktif' ? 'var(--bad)' : 'var(--ok)'}" ${actionAttributes("click", [["konfirmasiStatusUser",[u.id_user]]])}>${u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button>`}
          ${diriSendiri ? '' : `<button type="button" class="icon-btn danger delete-trigger" title="Hapus user ${runtime.esc(u.nama)}" aria-label="Hapus user ${runtime.esc(u.nama)}" ${actionAttributes("click", [["konfirmasiHapusUser",[u.id_user]]])}>${runtime.svg(runtime.IKON_TONG, 16)}</button>`}
        </div></td>
      </tr>`;
    }).join('')}</tbody>`;
}

export function konfirmasiHapusUser(id) {
  const user = runtime.DAFTAR_USER.find(item => item.id_user === id);
  if (!user || user.id_user === runtime.PROFIL.id_user) return;

  bukaDialogHapus({
    entity: 'user',
    name: user.nama,
    detailPrefix: '(',
    detail: `@${user.username}`,
    detailSuffix: ')',
    note: 'User yang tercatat dalam aktivitas tidak dapat dihapus. Nonaktifkan akun untuk menghentikan akses tanpa menghapus riwayat.',
    action: 'hapusUserUI',
    id,
  });
}

export async function hapusUserUI(id) {
  try {
    await runtime.api('hapusUser', id);
    runtime.closeModal();
    runtime.toast('User dihapus.');
    await halUsers();
  } catch (e) { runtime.toast(e.message); }
}

export function formUserById(id) { formUser(runtime.DAFTAR_USER.find(u => u.id_user === id) || null); }

export function formUser(u) {
  u = u || {};
  const baru = !u.id_user;
  runtime.openModal(`<h3 style="margin:0 0 14px">${baru ? 'User baru' : 'Ubah user'}</h3>
    <div style="display:grid;gap:12px">
      <label class="f">Nama<input id="uNama" value="${runtime.esc(u.nama || '')}"></label>
      <label class="f">Username (huruf kecil, angka, titik, garis bawah)<input id="uUsername" class="mono" value="${runtime.esc(u.username || '')}"></label>
      <label class="f">Role<select id="uRole">${runtime.ROLE_OPSI.map(r => `<option value="${r}" ${(u.role || 'kasir') === r ? 'selected' : ''}>${runtime.ROLE[r]}</option>`).join('')}</select></label>
      ${baru ? `<label class="f">Password sementara (minimal 6 karakter)<input id="uPassword" type="text" autocomplete="off"></label>
        <div class="muted small">User wajib mengganti password ini saat pertama masuk.</div>` : ''}
    </div>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanUserUI",[u.id_user || '']]])}>Simpan</button>
    </div>`);
}

export async function simpanUserUI(id) {
  try {
    await runtime.api('simpanUser', {
      id_user: id, nama: runtime.$('#uNama').value, username: runtime.$('#uUsername').value, role: runtime.$('#uRole').value,
      password: runtime.$('#uPassword') ? runtime.$('#uPassword').value : ''
    });
    runtime.closeModal();
    runtime.toast('User disimpan.');
    halUsers();
  } catch (e) { runtime.toast(e.message); }
}

export function resetPasswordUI(id) {
  const u = runtime.DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  runtime.openModal(`<h3 style="margin:0 0 10px">Reset password ${runtime.esc(u.nama)}</h3>
    <p class="muted small" style="margin:0 0 12px">Password lama tidak bisa dilihat lagi. Beri password sementara dan sampaikan ke user. Sesi user yang sedang aktif langsung dihentikan.</p>
    <label class="f">Password sementara (minimal 6 karakter)<input id="rpBaru" type="text" autocomplete="off"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["resetPasswordSimpan",[id]]])}>Reset</button>
    </div>`);
}

export async function resetPasswordSimpan(id) {
  try {
    await runtime.api('resetPasswordUser', id, runtime.$('#rpBaru').value);
    runtime.closeModal();
    runtime.toast('Password sementara disimpan.');
    halUsers();
  } catch (e) { runtime.toast(e.message); }
}

export function konfirmasiStatusUser(id) {
  const u = runtime.DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  const aktifkan = u.status !== 'aktif';
  runtime.openModal(`<h3 style="margin:0 0 10px">${aktifkan ? 'Aktifkan' : 'Nonaktifkan'} user?</h3>
    <p>${runtime.esc(u.nama)} (${runtime.esc(u.username)}) ${aktifkan
      ? 'akan bisa masuk lagi.'
      : 'tidak bisa masuk lagi. Sesi yang sedang berjalan langsung dihentikan. Riwayat transaksinya tetap tersimpan.'}</p>
    <div class="row-end" style="margin-top:14px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" style="${aktifkan ? '' : 'background:var(--bad);border-color:var(--bad)'}"
        ${actionAttributes("click", [["ubahStatusUI",[id, aktifkan ? 'aktif' : 'nonaktif']]])}>${aktifkan ? 'Aktifkan' : 'Nonaktifkan'}</button>
    </div>`);
}

export async function ubahStatusUI(id, status) {
  try {
    await runtime.api('ubahStatusUser', id, status);
    runtime.closeModal();
    runtime.toast('Status user diubah.');
    halUsers();
  } catch (e) { runtime.toast(e.message); }
}

export function fotoUserUI(id) {
  const u = runtime.DAFTAR_USER.find(x => x.id_user === id);
  if (!u) return;
  runtime.FOTO_BARU = null;
  runtime.FOTO_USER_ID = id;
  runtime.openModal(`<h3 style="margin:0 0 14px">Foto ${runtime.esc(u.nama)}</h3>
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px">
      <div id="fotoPratinjau" class="av" style="width:72px;height:72px;font-size:22px;cursor:default">${u.foto_url
        ? `<img src="${runtime.esc(u.foto_url)}" alt="">` : runtime.esc(runtime.inisial(u.nama))}</div>
      <div class="muted small">${runtime.esc(runtime.ROLE[u.role] || u.role)} · ${runtime.esc(u.username)}</div>
    </div>
    <label class="f">Pilih foto (PNG atau JPG, maksimal 500 KB)<input type="file" accept="image/png,image/jpeg" ${actionAttributes("change", [["pilihBerkas",['@element', "foto"]]])}></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanFotoUserUI",[]]])}>Simpan foto</button>
    </div>`);
}

export async function simpanFotoUserUI() {
  if (!runtime.FOTO_BARU) return runtime.toast('Pilih foto dulu.');
  try {
    const url = await runtime.api('uploadFotoProfil', runtime.FOTO_BARU.base64, runtime.FOTO_BARU.mime, runtime.FOTO_USER_ID);
    // Jika yang diganti fotonya sendiri, avatar di sidebar ikut diperbarui
    if (runtime.FOTO_USER_ID === runtime.PROFIL.id_user) {
      runtime.PROFIL.foto_url = url;
      runtime.terapkanAvatar();
    }
    runtime.FOTO_BARU = null;
    runtime.closeModal();
    runtime.toast('Foto diperbarui.');
    halUsers();
  } catch (e) { runtime.toast(e.message); }
}