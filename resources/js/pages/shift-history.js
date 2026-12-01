export async function halRiwayatShift() {
  const sampai = hariIni();
  const dari = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
    .toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });

  $('#sub').textContent = ME.role === 'kasir'
    ? 'Riwayat shift Anda'
    : 'Riwayat shift seluruh kasir';
  $('#view').innerHTML = `
    <section class="card row-wrap" style="gap:10px;align-items:flex-end;margin-bottom:14px">
      <label class="f">Dari<input type="date" id="shiftDari" value="${dari}"></label>
      <label class="f">Sampai<input type="date" id="shiftSampai" value="${sampai}"></label>
      <button class="btn pri" onclick="muatRiwayatShift()">Tampilkan</button>
      <span class="muted small">Maksimal 300 shift. Kasir hanya melihat shiftnya sendiri.</span>
    </section>
    <section class="card flush"><div class="table-wrap"><table id="tblRiwayatShift"></table></div></section>`;

  await muatRiwayatShift();
}
