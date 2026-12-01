export function halPengaturan() {
  LOGO_BARU = null;
  const inisialToko = esc(TOKO.nama_toko.charAt(0).toUpperCase());

  $('#view').innerHTML = `
    <div class="set-grid">

      <section class="set-card">
        <div class="set-head">
          <h3>Identitas toko</h3>
          <p>Nama dan logo tampil di sidebar, halaman login, dan struk.</p>
        </div>
        <div class="set-body">
          <label class="f">Nama toko<input id="namaInput" value="${esc(TOKO.nama_toko)}"></label>
          <div class="col" style="gap:8px">
            <span class="set-label">Logo</span>
            <div class="logo-box">
              <div class="pratinjau" id="logoPratinjau">${TOKO.logo_url ? `<img src="${esc(TOKO.logo_url)}" alt="">` : inisialToko}</div>
              <div class="col" style="gap:6px;min-width:0;flex:1">
                <input type="file" accept="image/png,image/jpeg" onchange="pilihBerkas(this,'logo')">
                <span class="hint">PNG atau JPG, maksimal 500 KB. Tanpa logo, huruf awal nama toko dipakai.</span>
              </div>
            </div>
          </div>
        </div>
        <div class="set-foot"><button class="btn pri" onclick="simpanIdentitas()">Simpan identitas</button></div>
      </section>

      <section class="set-card">
        <div class="set-head">
          <h3>Aturan transaksi</h3>
          <p>Batas diskon manual kasir dan peringatan kedaluwarsa.</p>
        </div>
        <div class="set-body">
          <label class="f">Diskon manual maksimal untuk kasir (%)
            <input id="aDiskon" inputmode="numeric" value="${TOKO.diskon_maks}">
          </label>
          <span class="hint">Diskon di atas batas ini harus disetujui supervisor.</span>
          <label class="f">Peringatan kedaluwarsa (hari sebelum tanggal)
            <input id="aPeringatan" inputmode="numeric" value="${TOKO.peringatan_hari}">
          </label>
          <span class="hint">Kasir mendapat peringatan saat sisa umur batch sama dengan atau kurang dari angka ini.</span>
        </div>
        <div class="set-foot"><button class="btn pri" onclick="simpanAturan()">Simpan aturan</button></div>
      </section>

      <section class="set-card">
        <div class="set-head">
          <h3>Tampilan kasir</h3>
          <p>Cara produk ditambahkan ke keranjang di layar kasir.</p>
        </div>
        <div class="set-body">
          <label class="f">Gaya layar kasir
            <select id="gayaKasir">
              <option value="form" ${TOKO.gaya_kasir !== 'grid' ? 'selected' : ''}>Form (scan dan pencarian)</option>
              <option value="grid" ${TOKO.gaya_kasir === 'grid' ? 'selected' : ''}>Grid (kartu produk, klik untuk tambah)</option>
            </select>
          </label>
          <span class="hint">Form cocok untuk kasir yang memakai scanner barcode. Grid cocok untuk toko tanpa scanner.</span>
        </div>
        <div class="set-foot"><button class="btn pri" onclick="simpanGayaKasir()">Simpan tampilan</button></div>
      </section>

      <section class="set-card">
        <div class="set-head">
          <h3>Poin pelanggan</h3>
          <p>Aturan perolehan dan penukaran poin saat transaksi.</p>
        </div>
        <div class="set-body">
          <label class="f">Belanja untuk 1 poin (Rp)
            <input id="aPoinRp" inputmode="numeric" value="${fmt(TOKO.poin_per_rupiah)}" oninput="rp(this)">
          </label>
          <label class="f">Minimal poin untuk ditukar
            <input id="aPoinMin" inputmode="numeric" value="${fmt(TOKO.poin_minimal)}" oninput="rp(this)">
          </label>
          <label class="f">Nilai 1 poin saat ditukar (Rp)
            <input id="aPoinNilai" inputmode="numeric" value="${fmt(TOKO.nilai_poin)}" oninput="rp(this)">
          </label>
          <span class="hint">Contoh: belanja Rp10.000 = 1 poin. Dengan nilai Rp100 per poin, 100 poin = potongan Rp10.000.</span>
        </div>
        <div class="set-foot"><button class="btn pri" onclick="simpanPoin()">Simpan poin</button></div>
      </section>

    </div>`;
}


export async function simpanGayaKasir() {
  try {
    TOKO = await api('simpanPengaturan', { gaya_kasir: $('#gayaKasir').value });
    toast('Tampilan kasir disimpan.');
    halPengaturan();
  } catch (e) { toast(e.message); }
}

export async function simpanAturan() {
  try {
    TOKO = await api('simpanPengaturan', {
      diskon_kasir_maks_persen: num($('#aDiskon').value),
      peringatan_kedaluwarsa_hari: num($('#aPeringatan').value)
    });
    toast('Aturan transaksi disimpan.');
    halPengaturan();
  } catch (e) { toast(e.message); }
}

export async function simpanPoin() {
  try {
    TOKO = await api('simpanPengaturan', {
      poin_per_rupiah: num($('#aPoinRp').value),
      poin_minimal_tukar: num($('#aPoinMin').value),
      nilai_rupiah_per_poin: num($('#aPoinNilai').value)
    });
    toast('Pengaturan poin disimpan.');
    halPengaturan();
  } catch (e) { toast(e.message); }
}

export function bukaGantiPassword(paksa) {
  const kolom = (label, id, autocomplete) => `
    <label class="f">${label}
      <span class="input-wrap">
        <input id="${id}" type="password" autocomplete="${autocomplete}">
        <button type="button" class="eye" onclick="lihatSandi('${id}', this)" aria-label="Tampilkan password" title="Tampilkan password">${svg(IKON_MATA, 18)}</button>
      </span>
    </label>`;

  openModal(`
    <h3 style="margin:0 0 4px">${paksa ? 'Ganti password sementara' : 'Ganti password'}</h3>
    <p class="muted small" style="margin:0 0 16px">${paksa
      ? 'Password Anda masih password sementara. Masukkan password tersebut, lalu buat password baru untuk melanjutkan.'
      : 'Masukkan password lama untuk konfirmasi, lalu buat password baru.'}</p>
    <div style="display:grid;gap:14px" onkeydown="if(event.key==='Enter')simpanGantiPassword(${paksa})">
      ${kolom(paksa ? 'Password sementara' : 'Password lama', 'gpLama', 'current-password')}
      ${kolom('Password baru (minimal 6 karakter)', 'gpBaru', 'new-password')}
    </div>
    <div class="row-end" style="margin-top:18px">
      ${paksa ? '' : '<button class="btn" onclick="closeModal()">Batal</button>'}
      <button class="btn pri" onclick="simpanGantiPassword(${paksa})">Simpan password</button>
    </div>`);

  $('#gpLama').focus();
}

export function lihatSandi(id, tombol) {
  const input = document.getElementById(id);
  const tampil = input.type === 'password';
  input.type = tampil ? 'text' : 'password';
  const label = tampil ? 'Sembunyikan password' : 'Tampilkan password';
  tombol.setAttribute('aria-label', label);
  tombol.title = label;
  tombol.innerHTML = svg(tampil ? IKON_MATA_TUTUP : IKON_MATA, 18);
  input.focus();
}

export async function simpanGantiPassword(paksa) {
  const lama = $('#gpLama').value;
  const baru = $('#gpBaru').value;

  if (!lama) return toast(paksa ? 'Password sementara wajib diisi.' : 'Password lama wajib diisi.');
  if (baru.length < 6) return toast('Password baru minimal 6 karakter.');
  if (baru === lama) return toast('Password baru harus berbeda dari password lama.');

  try {
    await api('gantiPassword', lama, baru);
    closeModal();
    toast('Password berhasil diganti.');
    if (paksa) await mulai({ transisiWelcome: true });
  } catch (e) { toast(e.message); }
}

export function logoHtml(t) {
  return t.logo_url ? `<img src="${esc(t.logo_url)}" alt="">` : esc(t.nama_toko.charAt(0).toUpperCase());
}

export function terapkanIdentitas(t) {
  $('#namaToko').textContent = t.nama_toko;
  $('#logoToko').innerHTML = logoHtml(t);
  $('#namaLogin').textContent = t.nama_toko;
  $('#logoLogin').innerHTML = logoHtml(t);
}

export function terapkanAvatar() {
  $('#avatar').innerHTML = PROFIL.foto_url
    ? `<img src="${esc(PROFIL.foto_url)}" alt="">`
    : esc(inisial(PROFIL.nama));
}

export function pilihBerkas(el, jenis) {
  const f = el.files[0];
  if (!f) return;
  if (!['image/png', 'image/jpeg'].includes(f.type)) { toast('Format harus PNG atau JPG.'); el.value = ''; return; }
  if (f.size > 500 * 1024) { toast('Ukuran gambar maksimal 500 KB.'); el.value = ''; return; }
  const r = new FileReader();
  r.onload = () => {
    const data = { base64: r.result.split(',')[1], mime: f.type };
    if (jenis === 'logo') {
      LOGO_BARU = data;
      $('#logoPratinjau').innerHTML = `<img src="${r.result}" alt="" style="max-height:64px;border-radius:8px">`;
    } else {
      FOTO_BARU = data;
      $('#fotoPratinjau').innerHTML = `<img src="${r.result}" alt="">`;
    }
  };
  r.readAsDataURL(f);
}

export async function simpanIdentitas() {
  try {
    TOKO = await api('simpanPengaturan', { nama_toko: $('#namaInput').value });
    if (LOGO_BARU) {
      TOKO = await api('uploadLogo', LOGO_BARU.base64, LOGO_BARU.mime);
      LOGO_BARU = null;
    }
    terapkanIdentitas(TOKO);
    halPengaturan();
    toast('Identitas toko disimpan.');
  } catch (e) { toast(e.message); }
}

export function bukaProfil() {
  FOTO_BARU = null;
  openModal(`<h3 style="margin:0 0 14px">Foto profil</h3>
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px">
      <div id="fotoPratinjau" class="av" style="width:72px;height:72px;font-size:22px">${PROFIL.foto_url
        ? `<img src="${esc(PROFIL.foto_url)}" alt="">` : esc(inisial(PROFIL.nama))}</div>
      <div><div class="fw">${esc(PROFIL.nama)}</div>
        <div class="muted small">${esc(ROLE[PROFIL.role] || PROFIL.role)} · ${esc(PROFIL.username)}</div></div>
    </div>
    <label class="f">Pilih foto (PNG atau JPG, maksimal 500 KB)<input type="file" accept="image/png,image/jpeg" onchange="pilihBerkas(this,'foto')"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="closeModal()">Batal</button>
      <button class="btn pri" onclick="simpanFotoUI()">Simpan foto</button>
    </div>`);
}

export async function simpanFotoUI() {
  if (!FOTO_BARU) return toast('Pilih foto dulu.');
  try {
    PROFIL.foto_url = await api('uploadFotoProfil', FOTO_BARU.base64, FOTO_BARU.mime);
    FOTO_BARU = null;
    terapkanAvatar();
    closeModal();
    toast('Foto profil diperbarui.');
  } catch (e) { toast(e.message); }
}