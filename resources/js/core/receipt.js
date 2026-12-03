
import { runtime } from './runtime.js';
import { actionAttributes } from './action-dispatcher.js';

export function buatHtmlStruk(data) {
  const toko = runtime.TOKO || {};
  const lebar = toko.ukuran_struk_mm === 58 ? 58 : 80;
  const potong = n => `−Rp${runtime.fmt(n)}`;

  const logo = toko.logo_url
    ? `<img class="struk-logo" src="${runtime.esc(toko.logo_url)}" alt="Logo toko">`
    : '';

  const identitas = `
    ${logo}
    <b>${runtime.esc(toko.nama_toko || 'Toko')}</b>
    ${toko.alamat_toko
      ? `<div class="muted small">${runtime.esc(toko.alamat_toko)}</div>`
      : ''}
    ${toko.telepon_toko
      ? `<div class="muted small">${runtime.esc(toko.telepon_toko)}</div>`
      : ''}
    <div class="muted small">${runtime.esc(data.no_struk || '')}</div>
    ${data.waktu
      ? `<div class="muted small">${runtime.esc(data.waktu)}${data.kasir ? ` · ${runtime.esc(data.kasir)}` : ''}</div>`
      : ''}
    ${data.pelanggan
      ? `<div class="muted small">Pelanggan: ${runtime.esc(data.pelanggan)}</div>`
      : ''}
  `;

  const items = (data.items || []).map(i => `
    <div class="struk-item">
      <div>${runtime.esc(i.nama)}</div>
      <div class="row">
        <span class="muted small">
          ${runtime.fmtQty(i.qty)} ${runtime.esc(i.satuan)} ×
          ${i.diskon
            ? `<s>Rp${runtime.fmt(i.hargaAwal)}</s>
               <span class="struk-harga-promo">Rp${runtime.fmt(i.hargaAkhir)}</span>`
            : `Rp${runtime.fmt(i.hargaAwal)}`}
        </span>
        <span>Rp${runtime.fmt(i.subtotal)}</span>
      </div>
    </div>
  `).join('');

  const diskon = (data.diskon || [])
    .filter(d => Number(d.nilai) > 0)
    .map(d => `
      <div class="row">
        <span>${runtime.esc(d.label)}</span>
        <span>${potong(d.nilai)}</span>
      </div>
    `).join('');

  const poin = data.poinPotongan
    ? `<div class="row">
        <span>Tukar poin (${runtime.fmt(data.poinDipakai || 0)})</span>
        <span>${potong(data.poinPotongan)}</span>
      </div>`
    : '';

  const status = data.status === 'void'
    ? `<div class="center bad fw">
        VOID: ${runtime.esc(data.alasanVoid || '')}
        ${data.voidOleh ? `(oleh ${runtime.esc(data.voidOleh)})` : ''}
      </div>`
    : '';

  const tombolVoid = data.bisaVoid
    ? `<button class="btn" style="color:var(--bad)"
        ${actionAttributes('click', [['formVoid', [data.no_struk]]])}>
        Void
      </button>`
    : '';

  return `
    <div class="struk struk-${lebar}">
      <div class="center">${identitas}</div>

      ${status}
      <div class="struk-garis"></div>
      <div class="struk-items">
        ${items}
      </div>
      <div class="struk-garis"></div>
      <div class="struk-ringkasan">
        <div class="row">
          <span>Subtotal</span>
          <span>Rp${runtime.fmt(data.subtotal)}</span>
        </div>

        ${diskon}

        ${poin}

        <div class="row">
          <b>Total</b>
          <b>Rp${runtime.fmt(data.total)}</b>
        </div>

        <div class="row">
          <span>Metode</span>
          <span>${runtime.esc(data.metode || '')}</span>
        </div>

        <div class="row">
          <span>Bayar</span>
          <span>Rp${runtime.fmt(data.bayar)}</span>
        </div>

        <div class="row">
          <span>Kembali</span>
          <span>Rp${runtime.fmt(data.kembali)}</span>
        </div>
      </div>

      ${data.poinDidapat
        ? `<div class="row">
            <span>Poin didapat</span>
            <span>+${runtime.fmt(data.poinDidapat)}</span>
          </div>`
        : ''}

      ${data.poinSaldo !== undefined && data.poinSaldo !== null
        ? `<div class="row">
            <span>Saldo poin</span>
            <span>${runtime.fmt(data.poinSaldo)}</span>
          </div>`
        : ''}

      <div class="row-end" style="margin-top:12px">
        ${tombolVoid}
        <button class="btn"
          ${actionAttributes('click', [['closeModal', []]])}>
          Tutup
        </button>
        <button class="btn pri"
          ${actionAttributes('click', [['print', []]])}>
          ${runtime.svg(runtime.IKON_STRUK, 16)}
          ${data.labelCetak || 'Cetak'}
        </button>
      </div>
    </div>
  `;
}
