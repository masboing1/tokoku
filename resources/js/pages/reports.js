import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halLaporan() {
  runtime.$('#view').innerHTML = `
    <div style="display:flex;gap:6px"><button class="btn sm pri" id="tabStok" ${actionAttributes("click", [["tabLaporan",["stok"]]])}>Stok</button>
      <button class="btn sm" id="tabLaba" ${actionAttributes("click", [["tabLaporan",["laba"]]])}>Laba rugi</button></div>
    <div id="isiLaporan"></div>`;
  tabLaporan('stok');
}


export async function muatRingkasan() {
  try {
    const d = await runtime.api('getRingkasanPenjualan', runtime.$('#rDari').value, runtime.$('#rSampai').value);
    const metode = Object.entries(d.metode);
    runtime.$('#isiRingkasan').innerHTML = `
      <div class="grid4" style="margin-top:16px">
        ${runtime.kpi('Omzet (setelah diskon)', 'Rp' + runtime.fmt(d.omzet))}
        ${runtime.kpi('Jumlah transaksi', runtime.fmt(d.jumlah_transaksi))}
        ${runtime.kpi('Jumlah void', `<span class="bad">${runtime.fmt(d.jumlah_void)}</span>`)}
        ${runtime.kpi('Nilai void', 'Rp' + runtime.fmt(d.nilai_void))}
      </div>
      <div class="card" style="margin-top:16px"><b>Per metode bayar</b>
        ${metode.length ? metode.map(([m, v]) => `<div class="row" style="padding:6px 0"><span>${runtime.esc(m)} (${runtime.fmt(v.jumlah)} transaksi)</span><span>Rp${runtime.fmt(v.total)}</span></div>`).join('')
          : '<p class="muted">Tidak ada transaksi pada periode ini.</p>'}
      </div>`;
  } catch (e) { runtime.toast(e.message); }
}

export async function tabLaporan(t) {
  runtime.$('#tabStok').classList.toggle('pri', t === 'stok');
  runtime.$('#tabLaba').classList.toggle('pri', t === 'laba');
  if (t === 'stok') return laporanStok();
  return laporanLaba(runtime.hariIni().slice(0, 8) + '01', runtime.hariIni());
}

export async function laporanStok() {
  const d = await runtime.api('getLaporanBarang');
  runtime.$('#isiLaporan').innerHTML = `
    <div class="grid4" style="margin-top:14px">
      ${runtime.kpi('Nilai persediaan', 'Rp' + runtime.fmt(d.nilai_persediaan))}
      ${runtime.kpi('Produk stok menipis', runtime.fmt(d.menipis))}
      ${runtime.kpi('Batch ≤ 14 hari', runtime.fmt(d.batch_dekat.length))}
      ${runtime.kpi('Jumlah produk', runtime.fmt(d.produk.length))}
    </div>
    <div class="grid2" style="margin-top:16px">
      <div class="card" style="overflow:auto"><b>Stok terkini</b>
        <table style="margin-top:8px"><thead><tr><th>Produk</th><th class="r">Stok</th><th class="r">Minimum</th><th class="r">Nilai modal</th></tr></thead>
        <tbody>${d.produk.map(p => `<tr><td>${runtime.esc(p.nama)}${p.menipis ? ' <span class="pill p-bad">Menipis</span>' : ''}</td>
          <td class="r">${runtime.fmtQty(p.stok)}</td><td class="r">${runtime.fmtQty(p.stok_minimum)}</td><td class="r">${runtime.fmt(p.nilai)}</td></tr>`).join('')}</tbody></table></div>
      <div class="card"><b>Batch mendekati kedaluwarsa</b>
        ${d.batch_dekat.length ? d.batch_dekat.map(b => `<div class="row" style="padding:6px 0"><span>${runtime.esc(b.produk)}<div class="muted small">${runtime.tglTampil(b.tanggal_kedaluwarsa)} · ${runtime.fmtQty(b.qty)} unit</div></span>
          <span class="pill ${b.sisa_hari < 0 ? 'p-bad' : b.sisa_hari <= d.peringatan_hari ? 'p-warn' : 'p-mute'}">${b.sisa_hari < 0 ? 'Lewat' : b.sisa_hari + ' hari'}</span></div>`).join('')
          : '<p class="muted">Tidak ada batch yang mendekati kedaluwarsa.</p>'}
      </div>
    </div>`;
}

export async function laporanLaba(dari, sampai) {
  runtime.$('#isiLaporan').innerHTML = `
    <div class="card" style="margin-top:14px;display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap">
      <label class="f">Dari<input type="date" id="dari" value="${dari}"></label>
      <label class="f">Sampai<input type="date" id="sampai" value="${sampai}"></label>
      <button class="btn pri" ${actionAttributes("click", [["tampilkanLaba",[]]])}>Tampilkan</button></div>
    <div id="hasilLaba"></div>`;
  tampilkanLaba(dari, sampai);
}

export async function tampilkanLaba(dari, sampai) {
  dari = dari || runtime.$('#dari').value; sampai = sampai || runtime.$('#sampai').value;
  const d = await runtime.api('getLabaRugi', dari, sampai);
  runtime.$('#hasilLaba').innerHTML = `<div class="grid2" style="margin-top:16px">
    <div class="card"><b>Ringkasan ${runtime.tglTampil(d.dari)} s.d. ${runtime.tglTampil(d.sampai)}</b>
      <div class="row" style="padding:6px 0"><span>Omzet setelah diskon</span><span>Rp${runtime.fmt(d.omzet)}</span></div>
      <div class="row muted" style="padding:6px 0"><span>HPP</span><span>−Rp${runtime.fmt(d.hpp)}</span></div>
      <div class="row" style="padding:6px 0"><b>Laba kotor</b><b>Rp${runtime.fmt(d.laba_kotor)}</b></div>
      <div class="row muted" style="padding:6px 0"><span>Biaya operasional</span><span>−Rp${runtime.fmt(d.operasional)}</span></div>
      <div class="row bad" style="padding:6px 0"><span>Kerugian barang kedaluwarsa</span><span>−Rp${runtime.fmt(d.kerugian_barang)}</span></div>
      <div class="row" style="background:var(--accent-soft);border-radius:12px;padding:14px;margin-top:10px">
        <b>Laba bersih</b><span class="total" style="font-size:26px">Rp${runtime.fmt(d.laba_bersih)}</span></div>
    </div>
    <div class="card"><b>Info</b><p class="muted">${runtime.fmt(d.jumlah_transaksi)} transaksi selesai pada periode ini. Kerugian barang dihitung dari mutasi rusak dan kedaluwarsa.</p></div>
  </div>`;
}