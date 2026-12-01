import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halRiwayatShift() {
  const sampai = runtime.hariIni();
  const dari = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
    .toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });

  runtime.$('#sub').textContent = runtime.ME.role === 'kasir'
    ? 'Riwayat shift Anda'
    : 'Riwayat shift seluruh kasir';
  runtime.$('#view').innerHTML = `
    <section class="card row-wrap" style="gap:10px;align-items:flex-end;margin-bottom:14px">
      <label class="f">Dari<input type="date" id="shiftDari" value="${dari}"></label>
      <label class="f">Sampai<input type="date" id="shiftSampai" value="${sampai}"></label>
      <button class="btn pri" ${actionAttributes("click", [["muatRiwayatShift",[]]])}>Tampilkan</button>
      <span class="muted small">Maksimal 300 shift. Kasir hanya melihat shiftnya sendiri.</span>
    </section>
    <section class="card flush"><div class="table-wrap"><table id="tblRiwayatShift"></table></div></section>`;

  await runtime.muatRiwayatShift();
}
