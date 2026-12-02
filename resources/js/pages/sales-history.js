import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halRiwayat() {
  if (runtime.ME.role === 'pemilik') return runtime.halRingkasanPemilik();

  const kasirSaja = runtime.ME.role === 'kasir';
  const kasirOpsi = kasirSaja ? [] : await runtime.api('listUserTransaksi');
  const hari = runtime.hariIni();

  runtime.$('#sub').textContent = kasirSaja ? 'Transaksi Anda hari ini' : 'Semua transaksi penjualan';
  runtime.$('#view').innerHTML = `
    <section class="card row-wrap" style="gap:10px;align-items:flex-end;margin-bottom:14px">
      <label class="f">Dari<input type="date" id="rDari" value="${hari}" ${kasirSaja ? 'disabled' : ''}></label>
      <label class="f">Sampai<input type="date" id="rSampai" value="${hari}" ${kasirSaja ? 'disabled' : ''}></label>
      ${kasirSaja ? '' : `<label class="f">Kasir<select id="rKasir"><option value="">Semua kasir</option>${kasirOpsi.map(u => `<option value="${runtime.esc(u.id_user)}">${runtime.esc(u.nama)}</option>`).join('')}</select></label>`}
      <label class="f">Metode<select id="rMetode"><option value="">Semua</option><option>Tunai</option><option>QRIS</option><option>Transfer</option></select></label>
      <label class="f">Status<select id="rStatus"><option value="">Semua</option><option value="selesai">Selesai</option><option value="void">Void</option></select></label>
      <button class="btn pri" ${actionAttributes("click", [["muatRiwayat",[]]])}>Tampilkan</button>
      ${kasirSaja ? '<span class="muted small">Anda hanya melihat transaksi Anda sendiri hari ini.</span>' : ''}
    </section>
    <section class="card flush"><div class="table-wrap"><table id="tblRiwayat"></table></div></section>`;
  muatRiwayat();
}


export async function muatRiwayatShift() {
  let daftarShift;
  try {
    daftarShift = await runtime.api('listRiwayatShift', {
      dari: runtime.$('#shiftDari').value,
      sampai: runtime.$('#shiftSampai').value
    });
  } catch (e) {
    runtime.toast(e.message);
    return;
  }

  const rupiah = nilai => nilai === null ? '—' : `Rp${runtime.fmt(nilai)}`;
  const statusShift = shift => {
    if (!shift.waktu_tutup) return '<span class="pill p-info">Aktif</span>';
    if (shift.uang_fisik === null) return '<span class="pill p-warn">Belum dihitung</span>';
    return '<span class="pill p-ok">Ditutup</span>';
  };

  runtime.$('#tblRiwayatShift').innerHTML = `<thead><tr>
      <th>Buka</th><th>Tutup</th><th>Kasir</th><th class="r">Modal awal</th>
      <th class="r">Perkiraan</th><th class="r">Fisik</th><th class="r">Selisih</th><th>Status</th></tr></thead>
    <tbody>${daftarShift.length ? daftarShift.map(shift => {
      const selisih = shift.selisih === null
        ? '—'
        : `${shift.selisih > 0 ? '+' : shift.selisih < 0 ? '−' : ''}Rp${runtime.fmt(Math.abs(shift.selisih))}`;
      const kelasSelisih = shift.selisih === null ? 'muted' : shift.selisih === 0 ? 'ok-text' : 'bad';

      return `<tr>
        <td class="small muted">${runtime.wktTampil(shift.waktu_buka)}</td>
        <td class="small muted">${runtime.wktTampil(shift.waktu_tutup)}</td>
        <td>${runtime.esc(shift.kasir)}</td>
        <td class="r">${rupiah(shift.uang_awal)}</td>
        <td class="r">${rupiah(shift.uang_seharusnya)}</td>
        <td class="r">${rupiah(shift.uang_fisik)}</td>
        <td class="r fw ${kelasSelisih}">${selisih}</td>
        <td>${statusShift(shift)}</td>
      </tr>`;
    }).join('') : '<tr><td colspan="8" class="muted">Tidak ada shift pada rentang tanggal ini.</td></tr>'}</tbody>`;
}

export async function muatRiwayat() {
  const f = {
    dari: runtime.$('#rDari').value, sampai: runtime.$('#rSampai').value,
    kasir: runtime.$('#rKasir') ? runtime.$('#rKasir').value : '',
    metode: runtime.$('#rMetode').value, status: runtime.$('#rStatus').value
  };
  try {
    runtime.RIWAYAT = await runtime.api('listRiwayat', f);
  } catch (e) { runtime.toast(e.message); return; }

  const badge = s => s === 'void' ? '<span class="pill p-bad">Void</span>' : '<span class="pill p-ok">Selesai</span>';
  runtime.$('#tblRiwayat').innerHTML = `<thead><tr>
      <th>No. Struk</th><th>Waktu</th><th>Kasir</th><th>Pelanggan</th><th class="r">Total</th><th>Metode</th><th>Status</th></tr></thead>
    <tbody>${runtime.RIWAYAT.length ? runtime.RIWAYAT.map(t => `<tr style="cursor:pointer" ${actionAttributes("click", [["bukaDetailTransaksi",[t.no_struk]]])}>
      <td class="mono">${runtime.esc(t.no_struk)}</td>
      <td class="small muted">${runtime.wktTampil(t.waktu)}</td>
      <td>${runtime.esc(t.kasir)}</td>
      <td>${runtime.esc(t.pelanggan) || '-'}</td>
      <td class="r fw ${t.status === 'void' ? 'muted' : ''}" style="${t.status === 'void' ? 'text-decoration:line-through' : ''}">Rp${runtime.fmt(t.total)}</td>
      <td>${runtime.esc(t.metode)}</td>
      <td>${badge(t.status)}${t.status === 'void' ? `<div class="muted small">${runtime.esc(t.alasan_void)}</div>` : ''}</td>
    </tr>`).join('') : '<tr><td colspan="7" class="muted">Tidak ada transaksi pada filter ini.</td></tr>'}</tbody>`;
}

export async function bukaDetailTransaksi(no) {
  try {
    const d = await runtime.api('getDetailTransaksi', no);
    const bisaVoid = runtime.ME.role === 'supervisor' && d.status === 'selesai';
    const lebarStruk = runtime.TOKO.ukuran_struk_mm === 58 ? 58 : 80;
    runtime.openModal(`<div class="struk struk-${lebarStruk}">
      <div class="center"><b>${runtime.esc(runtime.TOKO.nama_toko)}</b>
        <div class="muted small">${runtime.esc(d.no_struk)}</div>
        <div class="muted small">${runtime.esc(d.waktu)} · ${runtime.esc(d.kasir)}</div>
        ${d.pelanggan ? `<div class="muted small">Pelanggan: ${runtime.esc(d.pelanggan)}</div>` : ''}
      </div>
      ${d.status === 'void' ? `<div class="center bad fw">VOID: ${runtime.esc(d.alasan_void)} (oleh ${runtime.esc(d.void_oleh)})</div>` : ''}
      <div style="margin-top:8px">
        ${d.items.map(i => `<div style="padding:4px 0">
          <div>${runtime.esc(i.nama)}</div>
          <div class="row"><span class="muted small">${runtime.fmtQty(i.qty)} ${runtime.esc(i.satuan)} × ${i.diskon_item ? `<s>Rp${runtime.fmt(i.harga_jual)}</s> <span class="ok-text">Rp${runtime.fmt(i.harga_promo)}</span>` : runtime.fmt(i.harga_jual)}</span><span>${runtime.fmt(i.subtotal)}</span></div>
        </div>`).join('')}
      </div>
      <div class="row"><span>Subtotal</span><span>Rp${runtime.fmt(d.subtotal)}</span></div>
      ${d.diskon ? `<div class="row"><span>Diskon kasir</span><span>−Rp${runtime.fmt(d.diskon)}</span></div>` : ''}
      ${d.diskon_promo ? `<div class="row"><span>Promo ${runtime.esc(d.kode_promo)}</span><span>−Rp${runtime.fmt(d.diskon_promo)}</span></div>` : ''}
      ${d.poin_potongan ? `<div class="row"><span>Tukar poin (${runtime.fmt(d.poin_dipakai)})</span><span>−Rp${runtime.fmt(d.poin_potongan)}</span></div>` : ''}
      <div class="row"><b>Total</b><b>Rp${runtime.fmt(d.total)}</b></div>
      <div class="row"><span>Metode</span><span>${runtime.esc(d.metode)}</span></div>
      <div class="row"><span>Bayar</span><span>Rp${runtime.fmt(d.bayar)}</span></div>
      <div class="row"><span>Kembali</span><span>Rp${runtime.fmt(d.kembali)}</span></div>
      ${d.poin_didapat ? `<div class="row"><span>Poin didapat</span><span>+${runtime.fmt(d.poin_didapat)}</span></div>` : ''}
      <div class="row-end" style="margin-top:12px">
        ${bisaVoid ? `<button class="btn" style="color:var(--bad)" ${actionAttributes("click", [["formVoid",[d.no_struk]]])}>Void</button>` : ''}
        <button class="btn" ${actionAttributes("click", [["closeModal",[]]])}>Tutup</button>
        <button class="btn pri" ${actionAttributes("click", [["print",[]]])}>${runtime.svg(runtime.IKON_STRUK, 16)} Cetak ulang</button>
      </div>
    </div>`);
  } catch (e) { runtime.toast(e.message); }
}

export function formVoid(no) {
  runtime.openModal(`<h3 style="margin:0 0 10px">Void transaksi ${runtime.esc(no)}?</h3>
    <p class="muted small" style="margin:0 0 12px">Stok dan poin pelanggan dikembalikan. Transaksi tetap tersimpan di riwayat dengan status void. Selisih kas shift tidak diubah, dan perlu dicek manual.</p>
    <label class="f">Alasan (wajib)<input id="vAlasan" placeholder="Contoh: salah scan qty, pembeli batal"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" ${actionAttributes("click", [["bukaDetailTransaksi",[no]]])}>Batal</button>
      <button class="btn pri" style="background:var(--bad);border-color:var(--bad)" ${actionAttributes("click", [["voidUI",[no]]])}>Void transaksi</button>
    </div>`);
}

export async function voidUI(no) {
  const alasan = runtime.$('#vAlasan').value.trim();
  if (!alasan) return runtime.toast('Alasan wajib diisi.');
  try {
    await runtime.api('voidTransaksi', no, alasan);
    runtime.closeModal();
    runtime.toast('Transaksi di-void.');
    muatRiwayat();
  } catch (e) { runtime.toast(e.message); }
}
