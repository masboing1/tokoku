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
