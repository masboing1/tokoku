export async function halRingkasanPemilik() {
  const hari = hariIni();
  $('#sub').textContent = 'Ringkasan agregat penjualan';
  $('#view').innerHTML = `
    <section class="card row-wrap">
      <label class="f">Dari<input type="date" id="rDari" value="${hari.slice(0, 8)}01"></label>
      <label class="f">Sampai<input type="date" id="rSampai" value="${hari}"></label>
      <button class="btn pri" onclick="muatRingkasan()">Tampilkan</button>
    </section>
    <div id="isiRingkasan"></div>`;
  muatRingkasan();
}
