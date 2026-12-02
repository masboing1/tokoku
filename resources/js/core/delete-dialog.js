import { actionAttributes } from './action-dispatcher.js';
import { runtime } from './runtime.js';

const DELETE_ICON = '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>';
const WARNING_ICON = '<path d="M12 9v4"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="10"/>';

export function bukaDialogHapus({
  entity,
  name,
  detailPrefix = '',
  detail = '',
  detailSuffix = '',
  consequence = 'akan dihapus permanen.',
  note,
  action,
  id,
  blockedMessage = '',
}) {
  const detailMarkup = detail
    ? ` ${runtime.esc(detailPrefix)}<span class="mono delete-dialog-detail">${runtime.esc(detail)}</span>${runtime.esc(detailSuffix)}`
    : '';
  const blockedMarkup = blockedMessage
    ? `<p class="bad delete-dialog-blocked">${runtime.esc(blockedMessage)}</p>`
    : '';
  const confirmButton = blockedMessage
    ? ''
    : `<button type="button" class="btn delete-confirm" ${actionAttributes("click", [[action, [id]]])}>${runtime.svg(runtime.IKON_TONG, 16)} Hapus ${runtime.esc(entity)}</button>`;

  runtime.openModal(`<div class="delete-dialog">
    <div class="delete-dialog-icon">${runtime.svg(DELETE_ICON, 28)}</div>
    <span class="delete-dialog-eyebrow">Hapus ${runtime.esc(entity)}</span>
    <h3>Yakin ingin menghapus?</h3>
    <p>${runtime.esc(entity)} <b>${runtime.esc(name)}</b>${detailMarkup} ${runtime.esc(consequence)}</p>
    ${blockedMarkup}
    ${note ? `<div class="delete-dialog-note">${runtime.svg(WARNING_ICON, 18)}<span>${runtime.esc(note)}</span></div>` : ''}
    <div class="row-end delete-dialog-actions">
      <button type="button" class="btn" ${actionAttributes("click", [["closeModal", []]])}>Batal</button>
      ${confirmButton}
    </div>
  </div>`);
}
