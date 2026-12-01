import { $ } from './format.js';

let toastTimeout;

export function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.style.display = 'block';
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => element.style.display = 'none', 3200);
}

export function openModal(html) {
    $('#modalBox').innerHTML = html;
    $('#modal').style.display = 'flex';
}

export function closeModal() {
    $('#modal').style.display = 'none';
}
