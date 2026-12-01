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
