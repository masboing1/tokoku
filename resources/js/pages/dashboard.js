import { runtime } from '../core/runtime.js';
import { actionAttributes } from '../core/action-dispatcher.js';
export async function halDashboard() {
  const d = await runtime.api('getDashboard');
  const metode = Object.entries(d.metode || {}).sort((a, b) => Number(b[1]) - Number(a[1]));
  const totalMetode = metode.reduce((sum, [, nilai]) => sum + Number(nilai || 0), 0);
  const jam = new Date().getHours();
  const sapaan = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 19 ? 'Selamat sore' : 'Selamat malam';
  const tanggal = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const rupiah = n => 'Rp' + runtime.fmt(n);
  const aksi = [];
  if (runtime.ME.role !== 'pemilik') aksi.push({id:'kasir',icon:runtime.IKON.kasir,title:'Buka kasir',desc:'Mulai transaksi penjualan'});
  if (['admin','kasir','supervisor'].includes(runtime.ME.role)) aksi.push({id:'produk',icon:runtime.IKON.produk,title:'Kelola produk',desc:'Lihat produk dan stok'});
  aksi.push({id:'riwayat',icon:runtime.IKON.laporan,title:'Riwayat transaksi',desc:'Periksa transaksi terbaru'});
  if (['admin','supervisor','pemilik'].includes(runtime.ME.role)) aksi.push({id:'laporan',icon:runtime.IKON.laporan,title:'Lihat laporan',desc:'Analisis performa toko'});
  const kartu = [
    {label:'Penjualan hari ini',value:rupiah(d.penjualan_hari_ini),note:'Total transaksi selesai hari ini',icon:runtime.IKON.laporan,tone:''},
    {label:'Jumlah transaksi',value:runtime.fmt(d.jumlah_transaksi),note:'Transaksi selesai hari ini',icon:runtime.IKON.kasir,tone:''},
    {label:'Stok menipis',value:runtime.fmt(d.stok_menipis),note:'Produk di bawah stok minimum',icon:runtime.IKON.produk,tone:'warn'},
    {label:'Batch kedaluwarsa',value:runtime.fmt(d.batch_kedaluwarsa),note:'Termasuk yang mendekati kedaluwarsa',icon:runtime.IKON_PERINGATAN,tone:'danger'}
  ];
  runtime.$('#sub').textContent = 'Ringkasan aktivitas dan kondisi operasional toko';
  runtime.$('#view').innerHTML = `
    <section class="dash-hero">
      <div>
        <div class="dash-eyebrow">Ringkasan operasional</div>
        <h2 class="dash-title">${runtime.esc(sapaan)}, ${runtime.esc(runtime.ME.nama || 'Pengguna')}!</h2>
        <div class="dash-date">${runtime.esc(tanggal)} <span aria-hidden="true">·</span> Berikut ringkasan toko hari ini.</div>
      </div>
      <div class="dash-hero-mark">${runtime.svg(runtime.IKON.dashboard,26)}</div>
    </section>
    <section class="dash-kpis" aria-label="Statistik utama">
      ${kartu.map(k => `
        <article class="card dash-kpi">
          <div class="dash-kpi-top">
            <span class="dash-kpi-label">${k.label}</span>
            <span class="dash-kpi-icon ${k.tone}">${runtime.svg(k.icon,19)}</span>
          </div>
          <div>
            <div class="dash-kpi-value">${k.value}</div>
            <div class="dash-kpi-note">${k.note}</div>
          </div>
        </article>`).join('')}
    </section>
    <section class="grid2">
      <article class="card dash-panel">
        <div class="row">
          <div>
            <div class="dash-section-title">Penjualan berdasarkan metode</div>
            <div class="small muted" style="margin-top:3px">Distribusi pembayaran hari ini</div>
          </div>
          <span class="chip chip-ok">Hari ini</span>
        </div>
        ${metode.length ? metode.map(([nama, nilai]) => {
          const persen = totalMetode > 0 ? Math.round(Number(nilai || 0) / totalMetode * 100) : 0;
          return `<div class="dash-method">
            <span class="dash-method-name">${runtime.esc(nama)}</span>
            <span class="dash-track" role="img" aria-label="${persen}%"><span class="dash-fill" style="display:block;width:${persen}%"></span></span>
            <span class="dash-method-value">${rupiah(nilai)}</span>
          </div>`;
        }).join('') : `
          <div class="dash-empty">
            ${runtime.svg(runtime.IKON.laporan,25)}
            <strong>Belum ada transaksi hari ini</strong>
            <span class="small">Ringkasan metode pembayaran akan muncul setelah transaksi selesai.</span>
          </div>`}
      </article>
      <article class="card dash-panel">
        <div class="dash-section-title">Akses cepat</div>
        <div class="small muted" style="margin-top:3px">Buka fitur yang sering digunakan</div>
        <div class="dash-actions">
          ${aksi.map(a => `
            <button class="dash-action" ${actionAttributes("click", [["go",[a.id]]])}>
              <span class="dash-action-icon">${runtime.svg(a.icon,18)}</span>
              <span><strong>${a.title}</strong><small>${a.desc}</small></span>
            </button>`).join('')}
        </div>
      </article>
    </section>
    <section class="card dash-panel">
      <div class="row">
        <div>
          <div class="dash-section-title">Perlu perhatian</div>
          <div class="small muted" style="margin-top:3px">Pantau kondisi stok dan batch produk</div>
        </div>
        <span class="small muted">Status saat ini</span>
      </div>
      <div class="dash-alerts">
        <div class="dash-alert">
          <span class="dash-alert-label"><span class="dash-kpi-icon warn" style="width:30px;height:30px">${runtime.svg(runtime.IKON.produk,15)}</span>Produk dengan stok menipis</span>
          <span class="dash-alert-count">${runtime.fmt(d.stok_menipis)}</span>
        </div>
        <div class="dash-alert">
          <span class="dash-alert-label"><span class="dash-kpi-icon danger" style="width:30px;height:30px">${runtime.svg(runtime.IKON_PERINGATAN,15)}</span>Batch mendekati / melewati kedaluwarsa</span>
          <span class="dash-alert-count">${runtime.fmt(d.batch_kedaluwarsa)}</span>
        </div>
      </div>
    </section>`;
}
