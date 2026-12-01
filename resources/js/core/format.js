export const $ = (selector) => document.querySelector(selector);
export const fmt = (value) => Number(value || 0).toLocaleString('id-ID');
export const num = (value) => Number(String(value).replace(/[^\d]/g, '')) || 0;
export const dec = (value) => Number(String(value).replace(',', '.')) || 0;
export const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
export const inisial = (name) => String(name || '').split(' ').map((part) => part[0] || '').join('').slice(0, 2).toUpperCase();
export const hariIni = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
export const tglTampil = (date) => date ? new Date(date + 'T00:00:00+07:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }) : '-';
export const wktTampil = (datetime) => datetime ? tglTampil(String(datetime).slice(0, 10)) + ' ' + String(datetime).slice(11, 16) : '-';
export const kpi = (label, value) => `<div class="card kpi"><div class="l">${label}</div><div class="v">${value}</div></div>`;
export const fmtQty = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 3 });

export function rp(element) {
    const digits = String(element.value).replace(/\D/g, '');
    element.value = digits ? Number(digits).toLocaleString('id-ID') : '';
}
