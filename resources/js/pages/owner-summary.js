import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halRingkasanPemilik() {
  const hari = runtime.hariIni();
  runtime.$('#sub').textContent = 'Ringkasan agregat penjualan';
  runtime.$('#view').innerHTML = `
    <section class="card row-wrap">
      <label class="f">Dari<input type="date" id="rDari" value="${hari.slice(0, 8)}01"></label>
      <label class="f">Sampai<input type="date" id="rSampai" value="${hari}"></label>
      <button class="btn pri" ${actionAttributes("click", [["muatRingkasan",[]]])}>Tampilkan</button>
    </section>
    <div id="isiRingkasan"></div>`;
  runtime.muatRingkasan();
}
