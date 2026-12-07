import { actionAttributes } from './action-dispatcher.js';

export function createNavigation({ $, views, titles, icons, escapeHtml, closeMobileMenu }) {
    function renderMenu(allowedMenus) {
        const sections = [];
        allowedMenus.forEach((menu) => {
            if (!menu.grup) {
                sections.push({ menu });
                return;
            }

            let group = sections[sections.length - 1];
            if (!group || group.nama !== menu.grup) {
                group = { nama: menu.grup, menus: [] };
                sections.push(group);
            }
            group.menus.push(menu);
        });

        $('#menu').innerHTML = sections.map((section, index) => {
            if (section.menu) {
                const menu = section.menu;
                return `<button class="menu-item" data-id="${menu.id}" title="${escapeHtml(menu.label)}" ${actionAttributes('click', [['go', [menu.id]]])}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[menu.ikon]}</svg><span class="lbl">${escapeHtml(menu.label)}</span></button>`;
            }

            const submenuId = `menu-submenu-${index}`;
            const groupIcon = icons[section.menus[0].ikon] || icons.dashboard;
            const itemsHtml = section.menus.map((menu) => `<button class="menu-item" data-id="${menu.id}" title="${escapeHtml(menu.label)}" ${actionAttributes('click', [['go', [menu.id]]])}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[menu.ikon]}</svg><span class="lbl">${escapeHtml(menu.label)}</span></button>`).join('');

            return `<section class="menu-group">
      <button class="menu-group-toggle" type="button" ${actionAttributes('click', [['toggleMenuGroup', ['@element']]])} aria-expanded="false" aria-controls="${submenuId}" title="${escapeHtml(section.nama)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${groupIcon}</svg>
        <span class="group-title">${escapeHtml(section.nama)}</span>
        <svg class="group-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="menu-submenu" id="${submenuId}">${itemsHtml}</div>
    </section>`;
        }).join('');
    }

    async function go(id, waitForRender = false) {
        closeMobileMenu();
        document.querySelectorAll('.menu-item').forEach((button) => button.classList.toggle('on', button.dataset.id === id));
        const activeItem = document.querySelector(`.menu-item[data-id="${id}"]`);
        const activeGroup = activeItem ? activeItem.closest('.menu-group') : null;

        $('#judul').textContent = titles[id];
        $('#sub').textContent = '';
        $('#aksi').innerHTML = '';
        const view = $('#view');
        const aksi = $('#aksi');
        view.classList.remove('page-enter');
        aksi.classList.remove('page-enter');
        view.classList.add('page-loading');
        aksi.classList.add('page-loading');
        view.innerHTML = '';
        const render = Promise.resolve()
            .then(() => views[id]())
            .catch((error) => {
                view.innerHTML = `<div class="card bad">${escapeHtml(error.message)}</div>`;
            })
            .finally(() => {
                void view.offsetWidth;
                view.classList.remove('page-loading');
                aksi.classList.remove('page-loading');
                view.classList.add('page-enter');
                aksi.classList.add('page-enter');
                document.querySelectorAll('.menu-group').forEach((group) => {
                    const isActive = group === activeGroup;
                    group.classList.toggle('open', isActive);
                    group.querySelector('.menu-group-toggle').setAttribute('aria-expanded', String(isActive));
                });
            });

        if (waitForRender) {
            return render;
        }
    }

    return { go, renderMenu };
}

export function toggleMenuGroup(button) {
    const group = button.closest('.menu-group');
    const isOpen = group.classList.toggle('open');
    button.setAttribute('aria-expanded', String(isOpen));
}
