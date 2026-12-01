import { $ } from './format.js';

export function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.style.display = 'block';
    clearTimeout(window._t);
    window._t = setTimeout(() => element.style.display = 'none', 3200);
}

export function openModal(html) {
    $('#modalBox').innerHTML = html;
    $('#modal').style.display = 'flex';
}

export function closeModal() {
    $('#modal').style.display = 'none';
}
