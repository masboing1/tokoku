export async function halRiwayat() {
  if (ME.role === 'pemilik') return halRingkasanPemilik();

  const kasirSaja = ME.role === 'kasir';
  const kasirOpsi = kasirSaja ? [] : await api('listUserTransaksi');
  const hari = hariIni();

  $('#sub').textContent = kasirSaja ? 'Transaksi Anda hari ini' : 'Semua transaksi penjualan';
  $('#view').innerHTML = `
    <section class="card col" style="gap:12px">
      <div class="row-wrap">
        <label class="f">Dari<input type="date" id="rDari" value="${hari}" ${kasirSaja ? 'disabled' : ''}></label>
        <label class="f">Sampai<input type="date" id="rSampai" value="${hari}" ${kasirSaja ? 'disabled' : ''}></label>
        ${kasirSaja ? '' : `<label class="f">Kasir<select id="rKasir"><option value="">Semua kasir</option>${kasirOpsi.map(u => `<option value="${esc(u.id_user)}">${esc(u.nama)}</option>`).join('')}</select></label>`}
        <label class="f">Metode<select id="rMetode"><option value="">Semua</option><option>Tunai</option><option>QRIS</option><option>Transfer</option></select></label>
        <label class="f">Status<select id="rStatus"><option value="">Semua</option><option value="selesai">Selesai</option><option value="void">Void</option></select></label>
        <button class="btn pri" onclick="muatRiwayat()">Tampilkan</button>
      </div>
      ${kasirSaja ? '<div class="muted small">Anda hanya melihat transaksi Anda sendiri hari ini.</div>' : ''}
    </section>
    <section class="card flush"><div class="table-wrap"><table id="tblRiwayat"></table></div></section>`;
  muatRiwayat();
}


export async function muatRiwayatShift() {
  let daftarShift;
  try {
    daftarShift = await api('listRiwayatShift', {
      dari: $('#shiftDari').value,
      sampai: $('#shiftSampai').value
    });
  } catch (e) {
    toast(e.message);
    return;
  }

  const rupiah = nilai => nilai === null ? '—' : `Rp${fmt(nilai)}`;
  const statusShift = shift => {
    if (!shift.waktu_tutup) return '<span class="pill p-info">Aktif</span>';
    if (shift.uang_fisik === null) return '<span class="pill p-warn">Belum dihitung</span>';
    return '<span class="pill p-ok">Ditutup</span>';
  };

  $('#tblRiwayatShift').innerHTML = `<thead><tr>
      <th>Buka</th><th>Tutup</th><th>Kasir</th><th class="r">Modal awal</th>
      <th class="r">Perkiraan</th><th class="r">Fisik</th><th class="r">Selisih</th><th>Status</th></tr></thead>
    <tbody>${daftarShift.length ? daftarShift.map(shift => {
      const selisih = shift.selisih === null
        ? '—'
        : `${shift.selisih > 0 ? '+' : shift.selisih < 0 ? '−' : ''}Rp${fmt(Math.abs(shift.selisih))}`;
      const kelasSelisih = shift.selisih === null ? 'muted' : shift.selisih === 0 ? 'ok-text' : 'bad';

      return `<tr>
        <td class="small muted">${wktTampil(shift.waktu_buka)}</td>
        <td class="small muted">${wktTampil(shift.waktu_tutup)}</td>
        <td>${esc(shift.kasir)}</td>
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
    dari: $('#rDari').value, sampai: $('#rSampai').value,
    kasir: $('#rKasir') ? $('#rKasir').value : '',
    metode: $('#rMetode').value, status: $('#rStatus').value
  };
  try {
    RIWAYAT = await api('listRiwayat', f);
  } catch (e) { toast(e.message); return; }

  const badge = s => s === 'void' ? '<span class="pill p-bad">Void</span>' : '<span class="pill p-ok">Selesai</span>';
  $('#tblRiwayat').innerHTML = `<thead><tr>
      <th>No. Struk</th><th>Waktu</th><th>Kasir</th><th>Pelanggan</th><th class="r">Total</th><th>Metode</th><th>Status</th></tr></thead>
    <tbody>${RIWAYAT.length ? RIWAYAT.map(t => `<tr style="cursor:pointer" onclick="bukaDetailTransaksi('${esc(t.no_struk)}')">
      <td class="mono">${esc(t.no_struk)}</td>
      <td class="small muted">${wktTampil(t.waktu)}</td>
      <td>${esc(t.kasir)}</td>
      <td>${esc(t.pelanggan) || '-'}</td>
      <td class="r fw ${t.status === 'void' ? 'muted' : ''}" style="${t.status === 'void' ? 'text-decoration:line-through' : ''}">Rp${fmt(t.total)}</td>
      <td>${esc(t.metode)}</td>
      <td>${badge(t.status)}${t.status === 'void' ? `<div class="muted small">${esc(t.alasan_void)}</div>` : ''}</td>
    </tr>`).join('') : '<tr><td colspan="7" class="muted">Tidak ada transaksi pada filter ini.</td></tr>'}</tbody>`;
}

export async function bukaDetailTransaksi(no) {
  try {
    const d = await api('getDetailTransaksi', no);
    const bisaVoid = ME.role === 'supervisor' && d.status === 'selesai';
    openModal(`<div class="struk">
      <div class="center"><b>${esc(TOKO.nama_toko)}</b>
        <div class="muted small">${esc(d.no_struk)}</div>
        <div class="muted small">${esc(d.waktu)} · ${esc(d.kasir)}</div>
        ${d.pelanggan ? `<div class="muted small">Pelanggan: ${esc(d.pelanggan)}</div>` : ''}
      </div>
      ${d.status === 'void' ? `<div class="center bad fw">VOID: ${esc(d.alasan_void)} (oleh ${esc(d.void_oleh)})</div>` : ''}
      <div style="margin-top:8px">
        ${d.items.map(i => `<div style="padding:4px 0">
          <div>${esc(i.nama)}</div>
          <div class="row"><span class="muted small">${fmtQty(i.qty)} ${esc(i.satuan)} × ${fmt(i.harga_jual)}</span><span>${fmt(i.subtotal)}</span></div>
        </div>`).join('')}
      </div>
      <div class="row"><span>Subtotal</span><span>Rp${fmt(d.subtotal)}</span></div>
      ${d.diskon ? `<div class="row"><span>Diskon kasir</span><span>−Rp${fmt(d.diskon)}</span></div>` : ''}
      ${d.diskon_promo ? `<div class="row"><span>Promo ${esc(d.kode_promo)}</span><span>−Rp${fmt(d.diskon_promo)}</span></div>` : ''}
      ${d.poin_potongan ? `<div class="row"><span>Tukar poin (${fmt(d.poin_dipakai)})</span><span>−Rp${fmt(d.poin_potongan)}</span></div>` : ''}
      <div class="row"><b>Total</b><b>Rp${fmt(d.total)}</b></div>
      <div class="row"><span>Metode</span><span>${esc(d.metode)}</span></div>
      <div class="row"><span>Bayar</span><span>Rp${fmt(d.bayar)}</span></div>
      <div class="row"><span>Kembali</span><span>Rp${fmt(d.kembali)}</span></div>
      ${d.poin_didapat ? `<div class="row"><span>Poin didapat</span><span>+${fmt(d.poin_didapat)}</span></div>` : ''}
      <div class="row-end" style="margin-top:12px">
        ${bisaVoid ? `<button class="btn" style="color:var(--bad)" onclick="formVoid('${esc(d.no_struk)}')">Void</button>` : ''}
        <button class="btn" onclick="closeModal()">Tutup</button>
        <button class="btn pri" onclick="window.print()">${svg(IKON_STRUK, 16)} Cetak ulang</button>
      </div>
    </div>`);
  } catch (e) { toast(e.message); }
}

export function formVoid(no) {
  openModal(`<h3 style="margin:0 0 10px">Void transaksi ${esc(no)}?</h3>
    <p class="muted small" style="margin:0 0 12px">Stok dan poin pelanggan dikembalikan. Transaksi tetap tersimpan di riwayat dengan status void. Selisih kas shift tidak diubah, dan perlu dicek manual.</p>
    <label class="f">Alasan (wajib)<input id="vAlasan" placeholder="Contoh: salah scan qty, pembeli batal"></label>
    <div class="row-end" style="margin-top:16px">
      <button class="btn" onclick="bukaDetailTransaksi('${esc(no)}')">Batal</button>
      <button class="btn pri" style="background:var(--bad);border-color:var(--bad)" onclick="voidUI('${esc(no)}')">Void transaksi</button>
    </div>`);
}

export async function voidUI(no) {
  const alasan = $('#vAlasan').value.trim();
  if (!alasan) return toast('Alasan wajib diisi.');
  try {
    await api('voidTransaksi', no, alasan);
    closeModal();
    toast('Transaksi di-void.');
    muatRiwayat();
  } catch (e) { toast(e.message); }
}