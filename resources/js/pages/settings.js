import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';

let identitasTersimpanUntukLogo = null;

export function halPengaturan() {
  runtime.LOGO_BARU = null;
  identitasTersimpanUntukLogo = null;
  const inisialToko = runtime.esc(runtime.TOKO.nama_toko.charAt(0).toUpperCase());

  runtime.$('#view').innerHTML = `
    <div class="set-grid">

      <section class="set-card">
        <div class="set-head">
          <h3>Identitas toko</h3>
          <p>Nama dan logo tampil di sidebar, halaman login, dan struk.</p>
        </div>
        <div class="set-body">
          <label class="f">Nama toko<input id="namaInput" value="${runtime.esc(runtime.TOKO.nama_toko)}" ${actionAttributes("input", [["tandaiPengaturanBerubah",["identitas"]]])}></label>
          <label class="f">Alamat
            <input id="alamatInput" value="${runtime.esc(runtime.TOKO.alamat_toko || '')}" placeholder="Masukkan alamat" ${actionAttributes("input", [["tandaiPengaturanBerubah",["identitas"]]])}>
          </label>
          <label class="f">Nomor telepon
            <input id="teleponInput" type="tel" value="${runtime.esc(runtime.TOKO.telepon_toko || '')}" placeholder="Masukkan nomor telepon" ${actionAttributes("input", [["tandaiPengaturanBerubah",["identitas"]]])}>
          </label>
          <div class="col" style="gap:8px">
            <span class="set-label">Logo</span>
            <div class="logo-box">
              <div class="pratinjau" id="logoPratinjau">${runtime.TOKO.logo_url ? `<img src="${runtime.esc(runtime.TOKO.logo_url)}" alt="">` : inisialToko}</div>
              <div class="col" style="gap:6px;min-width:0;flex:1">
                <input type="file" accept="image/png,image/jpeg" ${actionAttributes("change", [["pilihBerkas",['@element', "logo"]]])}>
                <span class="hint">PNG atau JPG, maksimal 500 KB. Tanpa logo, huruf awal nama toko dipakai.</span>
              </div>
            </div>
          </div>
        </div>
        <div class="set-foot">
          <span id="statusIdentitas" class="set-save-status" data-dirty="false" role="status" aria-live="polite">Semua perubahan tersimpan</span>
          <button id="btnSimpanIdentitas" class="btn pri" ${actionAttributes("click", [["simpanIdentitas",[]]])}>Simpan identitas</button>
        </div>
      </section>

      <section class="set-card">
        <div class="set-head">
          <h3>Pengaturan transaksi</h3>
          <p>Atur tampilan kasir, peringatan kedaluwarsa, dan struk.</p>
        </div>
        <div class="set-body">
            <label class="f">Gaya layar kasir
              <select id="gayaKasir" ${actionAttributes("change", [["tandaiPengaturanBerubah",["transaksi"]]])}>
                <option value="form" ${runtime.TOKO.gaya_kasir !== 'grid' ? 'selected' : ''}>Form (scan dan pencarian)</option>
                <option value="grid" ${runtime.TOKO.gaya_kasir === 'grid' ? 'selected' : ''}>Grid (kartu produk, klik untuk tambah)</option>
              </select>
            </label>
            <span class="hint">Form cocok untuk kasir yang memakai scanner barcode. Grid cocok untuk toko tanpa scanner.</span>
            <label class="f">Peringatan kedaluwarsa (hari sebelum tanggal)
              <input id="aPeringatan" inputmode="numeric" value="${runtime.TOKO.peringatan_hari}" ${actionAttributes("input", [["tandaiPengaturanBerubah",["transaksi"]]])}>
            </label>
            <span class="hint">Kasir mendapat peringatan saat sisa umur batch sama dengan atau kurang dari angka ini.</span>
            <label class="f">Lebar kertas struk
              <select id="ukuranStruk" ${actionAttributes("change", [["tandaiPengaturanBerubah",["transaksi"]]])}>
                <option value="58" ${runtime.TOKO.ukuran_struk_mm === 58 ? 'selected' : ''}>58 mm</option>
                <option value="80" ${runtime.TOKO.ukuran_struk_mm === 80 ? 'selected' : ''}>80 mm</option>
              </select>
            </label>
            <span class="hint">Pilih sesuai lebar kertas printer thermal yang digunakan.</span>
        </div>
        <div class="set-foot">
          <span id="statusTransaksi" class="set-save-status" data-dirty="false" role="status" aria-live="polite">Semua perubahan tersimpan</span>
          <button class="btn pri" ${actionAttributes("click", [["simpanTransaksi",[]]])}>Simpan pengaturan transaksi</button>
        </div>
      </section>

      <section class="set-card">
        <div class="set-head">
          <h3>Poin pelanggan</h3>
          <p>Aturan perolehan dan penukaran poin saat transaksi.</p>
        </div>
        <div class="set-body">
          <label class="f">Belanja untuk 1 poin (Rp)
            <input id="aPoinRp" inputmode="numeric" value="${runtime.fmt(runtime.TOKO.poin_per_rupiah)}" ${actionAttributes("input", [["rp",['@element']], ["tandaiPengaturanBerubah",["poin"]]])}>
          </label>
          <label class="f">Minimal poin untuk ditukar
            <input id="aPoinMin" inputmode="numeric" value="${runtime.fmt(runtime.TOKO.poin_minimal)}" ${actionAttributes("input", [["rp",['@element']], ["tandaiPengaturanBerubah",["poin"]]])}>
          </label>
          <label class="f">Nilai 1 poin saat ditukar (Rp)
            <input id="aPoinNilai" inputmode="numeric" value="${runtime.fmt(runtime.TOKO.nilai_poin)}" ${actionAttributes("input", [["rp",['@element']], ["tandaiPengaturanBerubah",["poin"]]])}>
          </label>
          <span class="hint">Contoh: belanja Rp10.000 = 1 poin. Dengan nilai Rp100 per poin, 100 poin = potongan Rp10.000.</span>
        </div>
        <div class="set-foot">
          <span id="statusPoin" class="set-save-status" data-dirty="false" role="status" aria-live="polite">Semua perubahan tersimpan</span>
          <button class="btn pri" ${actionAttributes("click", [["simpanPoin",[]]])}>Simpan poin</button>
        </div>
      </section>

    </div>`;
}

export function tandaiPengaturanBerubah(bagian) {
  const statusId = {
    identitas: 'statusIdentitas',
    transaksi: 'statusTransaksi',
    poin: 'statusPoin'
  }[bagian];
  const status = statusId ? runtime.$(`#${statusId}`) : null;

  if (!status) {
    return;
  }

  const toko = runtime.TOKO;
  let berubah = false;

  if (bagian === 'identitas') {
    berubah = runtime.$('#namaInput').value !== String(toko.nama_toko || '')
      || runtime.$('#alamatInput').value !== String(toko.alamat_toko || '')
      || runtime.$('#teleponInput').value !== String(toko.telepon_toko || '')
      || Boolean(runtime.LOGO_BARU);
  } else if (bagian === 'transaksi') {
    berubah = runtime.$('#gayaKasir').value !== String(toko.gaya_kasir || 'form')
      || runtime.num(runtime.$('#aPeringatan').value) !== Number(toko.peringatan_hari)
      || runtime.$('#ukuranStruk').value !== String(toko.ukuran_struk_mm);
  } else if (bagian === 'poin') {
    berubah = runtime.num(runtime.$('#aPoinRp').value) !== Number(toko.poin_per_rupiah)
      || runtime.num(runtime.$('#aPoinMin').value) !== Number(toko.poin_minimal)
      || runtime.num(runtime.$('#aPoinNilai').value) !== Number(toko.nilai_poin);
  }

  const dirty = String(berubah);
  if (status.dataset.dirty === dirty) {
    return;
  }

  status.dataset.dirty = dirty;
  status.classList.toggle('is-dirty', berubah);
  status.textContent = berubah ? 'Ada perubahan belum disimpan' : 'Semua perubahan tersimpan';
}

export async function simpanTransaksi() {
  try {
    runtime.TOKO = await runtime.api('simpanPengaturan', {
      gaya_kasir: runtime.$('#gayaKasir').value,
      peringatan_kedaluwarsa_hari: runtime.num(runtime.$('#aPeringatan').value),
      ukuran_struk_mm: runtime.$('#ukuranStruk').value
    });
    tandaiPengaturanBerubah('transaksi');
    runtime.toast('Pengaturan transaksi disimpan.');
  } catch (e) {
    runtime.toast(e.message);
  }
}

export async function simpanPoin() {
  try {
    runtime.TOKO = await runtime.api('simpanPengaturan', {
      poin_per_rupiah: runtime.num(runtime.$('#aPoinRp').value),
      poin_minimal_tukar: runtime.num(runtime.$('#aPoinMin').value),
      nilai_rupiah_per_poin: runtime.num(runtime.$('#aPoinNilai').value)
    });
    tandaiPengaturanBerubah('poin');
    runtime.toast('Pengaturan poin disimpan.');
    halPengaturan();
  } catch (e) { runtime.toast(e.message); }
}

export function bukaGantiPassword(paksa) {
  const kolom = (label, id, autocomplete) => `
    <label class="f">${label}
      <span class="input-wrap">
        <input id="${id}" type="password" autocomplete="${autocomplete}">
        <button type="button" class="eye" ${actionAttributes("click", [["lihatSandi",[id, '@element']]])} aria-label="Tampilkan password" title="Tampilkan password">${runtime.svg(runtime.IKON_MATA, 18)}</button>
      </span>
    </label>`;
  const tombolBatal = paksa
    ? ''
    : `<button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>`;

  runtime.openModal(`
    <h3 style="margin:0 0 4px">${paksa ? 'Ganti password sementara' : 'Ganti password'}</h3>
    <p class="muted small" style="margin:0 0 16px">${paksa
      ? 'Password Anda masih password sementara. Masukkan password tersebut, lalu buat password baru untuk melanjutkan.'
      : 'Masukkan password lama untuk konfirmasi, lalu buat password baru.'}</p>
    <div style="display:grid;gap:14px" ${actionAttributes("keydown", [["simpanGantiPassword",[paksa]]], "Enter")}>
      ${kolom(paksa ? 'Password sementara' : 'Password lama', 'gpLama', 'current-password')}
      ${kolom('Password baru (minimal 6 karakter)', 'gpBaru', 'new-password')}
    </div>
    <div class="row-end" style="margin-top:18px">
      ${tombolBatal}
      <button class="btn pri" ${actionAttributes("click", [["simpanGantiPassword",[paksa]]])}>Simpan password</button>
    </div>`);

  runtime.$('#gpLama').focus();
}

export function lihatSandi(id, tombol) {
  const input = document.getElementById(id);
  const tampil = input.type === 'password';
  input.type = tampil ? 'text' : 'password';
  const label = tampil ? 'Sembunyikan password' : 'Tampilkan password';
  tombol.setAttribute('aria-label', label);
  tombol.title = label;
  tombol.innerHTML = runtime.svg(tampil ? runtime.IKON_MATA_TUTUP : runtime.IKON_MATA, 18);
  input.focus();
}

export async function simpanGantiPassword(paksa) {
  const lama = runtime.$('#gpLama').value;
  const baru = runtime.$('#gpBaru').value;

  if (!lama) return runtime.toast(paksa ? 'Password sementara wajib diisi.' : 'Password lama wajib diisi.');
  if (baru.length < 6) return runtime.toast('Password baru minimal 6 karakter.');
  if (baru === lama) return runtime.toast('Password baru harus berbeda dari password lama.');

  try {
    await runtime.api('gantiPassword', lama, baru);
    runtime.closeModal();
    runtime.toast('Password berhasil diganti.');
    if (paksa) await runtime.mulai({ transisiWelcome: true });
  } catch (e) { runtime.toast(e.message); }
}

export function logoHtml(t) {
  return t.logo_url ? `<img src="${runtime.esc(t.logo_url)}" alt="">` : runtime.esc(t.nama_toko.charAt(0).toUpperCase());
}

export function terapkanIdentitas(t) {
  const namaToko = String(t.nama_toko || 'Tokoku').trim() || 'Tokoku';
  const logoUrl = String(t.logo_url || '');

  document.title = namaToko;
  runtime.$('#namaToko').textContent = namaToko;
  runtime.$('#logoToko').innerHTML = logoHtml(t);
  runtime.$('#namaLogin').textContent = namaToko;
  runtime.$('#logoLogin').innerHTML = logoHtml(t);

  const favicon = runtime.$('#favicon');
  const initial = runtime.esc(namaToko.charAt(0).toUpperCase());
  const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0f766e"/><text x="32" y="45" text-anchor="middle" font-family="Arial" font-size="42" font-weight="700" fill="#fff">${initial}</text></svg>`;

  favicon.href = logoUrl || `data:image/svg+xml,${encodeURIComponent(fallbackSvg)}`;
}

export function terapkanAvatar() {
  const avatarHtml = runtime.PROFIL.foto_url
    ? `<img src="${runtime.esc(runtime.PROFIL.foto_url)}" alt="">`
    : runtime.esc(runtime.inisial(runtime.PROFIL.nama));

  runtime.$('#avatar').innerHTML = avatarHtml;
  runtime.$('#sidebarAvatar').innerHTML = avatarHtml;
}

export function pilihBerkas(el, jenis) {
  const f = el.files[0];
  if (!f) return;
  if (!['image/png', 'image/jpeg'].includes(f.type)) { runtime.toast('Format harus PNG atau JPG.'); el.value = ''; return; }
  if (f.size > 500 * 1024) { runtime.toast('Ukuran gambar maksimal 500 KB.'); el.value = ''; return; }
  const r = new FileReader();
  r.onload = () => {
    const data = { base64: r.result.split(',')[1], mime: f.type };
    if (jenis === 'logo') {
      runtime.LOGO_BARU = data;
      runtime.$('#logoPratinjau').innerHTML = `<img src="${r.result}" alt="" style="max-height:64px;border-radius:8px">`;
      tandaiPengaturanBerubah('identitas');
    } else {
      runtime.FOTO_BARU = data;
      runtime.$('#fotoPratinjau').innerHTML = `<img src="${r.result}" alt="">`;
    }
  };
  r.readAsDataURL(f);
}

export async function simpanIdentitas() {
  const tombol = runtime.$('#btnSimpanIdentitas');
  if (tombol.disabled) {
    return;
  }

  let labelAkhir = 'Simpan identitas';
  tombol.disabled = true;
  tombol.textContent = 'Menyimpan...';

  const dataIdentitas = {
    nama_toko: runtime.$('#namaInput').value,
    alamat_toko: runtime.$('#alamatInput').value,
    telepon_toko: runtime.$('#teleponInput').value
  };
  const adaLogoBaru = Boolean(runtime.LOGO_BARU);
  const identitasSamaDenganYangTersimpan = identitasTersimpanUntukLogo
    && Object.keys(dataIdentitas).every(kunci => dataIdentitas[kunci] === identitasTersimpanUntukLogo[kunci]);

  try {
    if (!runtime.LOGO_BARU || !identitasSamaDenganYangTersimpan) {
      runtime.TOKO = await runtime.api('simpanPengaturan', dataIdentitas);
      terapkanIdentitas(runtime.TOKO);
      tandaiPengaturanBerubah('identitas');
    }

    if (runtime.LOGO_BARU) {
      try {
        runtime.TOKO = await runtime.api(
          'uploadLogo',
          runtime.LOGO_BARU.base64,
          runtime.LOGO_BARU.mime
        );
        runtime.LOGO_BARU = null;
        terapkanIdentitas(runtime.TOKO);
        tandaiPengaturanBerubah('identitas');
      } catch (e) {
        identitasTersimpanUntukLogo = dataIdentitas;
        tandaiPengaturanBerubah('identitas');
        labelAkhir = 'Coba unggah logo lagi';
        runtime.toast(`Identitas tersimpan, tetapi logo gagal diunggah: ${e.message}`);
        return;
      }
    }

    identitasTersimpanUntukLogo = null;
    halPengaturan();
    runtime.toast(adaLogoBaru ? 'Identitas toko dan logo disimpan.' : 'Identitas toko disimpan.');
  } catch (e) {
    runtime.toast(`Identitas toko gagal disimpan: ${e.message}`);
  } finally {
    if (tombol.isConnected) {
      tombol.disabled = false;
      tombol.textContent = labelAkhir;
    }
  }
}

export function bukaProfil() {
  runtime.FOTO_BARU = null;
  runtime.openModal(`<h3 style="margin:0 0 14px">Foto profil</h3>
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px">
      <div id="fotoPratinjau" class="av" style="width:72px;height:72px;font-size:22px">${runtime.PROFIL.foto_url
        ? `<img src="${runtime.esc(runtime.PROFIL.foto_url)}" alt="">` : runtime.esc(runtime.inisial(runtime.PROFIL.nama))}</div>
      <div><div class="fw">${runtime.esc(runtime.PROFIL.nama)}</div>
        <div class="muted small">${runtime.esc(runtime.ROLE[runtime.PROFIL.role] || runtime.PROFIL.role)} · ${runtime.esc(runtime.PROFIL.username)}</div></div>
    </div>
    <label class="f">Pilih foto (PNG atau JPG, maksimal 500 KB)<input type="file" accept="image/png,image/jpeg" ${actionAttributes("change", [["pilihBerkas",['@element', "foto"]]])}></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Batal</button>
      <button class="btn pri" ${actionAttributes("click", [["simpanFotoUI",[]]])}>Simpan foto</button>
    </div>`);
}

export async function simpanFotoUI() {
  if (!runtime.FOTO_BARU) return runtime.toast('Pilih foto dulu.');
  try {
    runtime.PROFIL.foto_url = await runtime.api('uploadFotoProfil', runtime.FOTO_BARU.base64, runtime.FOTO_BARU.mime);
    runtime.FOTO_BARU = null;
    terapkanAvatar();
    runtime.closeModal();
    runtime.toast('Foto profil diperbarui.');
  } catch (e) { runtime.toast(e.message); }
}
