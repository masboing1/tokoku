import { actionAttributes } from './action-dispatcher.js';

export function createNavigation({ $, views, titles, icons, escapeHtml, closeMobileMenu }) {
    let searchSnapshot = null;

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
                return `<button class="menu-item nav-link" data-id="${menu.id}" title="${escapeHtml(menu.label)}" ${actionAttributes('click', [['go', [menu.id]]])}><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[menu.ikon]}</svg><span class="nav-text lbl">${escapeHtml(menu.label)}</span></button>`;
            }

            const submenuId = `menu-submenu-${index}`;
            const groupIcon = icons[section.menus[0].ikon] || icons.dashboard;
            const itemsHtml = section.menus.map((menu) => `<button class="menu-item nav-sublink" data-id="${menu.id}" title="${escapeHtml(menu.label)}" ${actionAttributes('click', [['go', [menu.id]]])}><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[menu.ikon]}</svg><span class="nav-text lbl">${escapeHtml(menu.label)}</span></button>`).join('');

            return `<section class="nav-group nav-tree">
      <button class="nav-toggle nav-link" type="button" ${actionAttributes('click', [['toggleMenuGroup', ['@element']]])} aria-expanded="false" aria-controls="${submenuId}" title="${escapeHtml(section.nama)}">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${groupIcon}</svg>
        <span class="nav-text">${escapeHtml(section.nama)}</span>
        <svg class="nav-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="nav-sub" id="${submenuId}"><div class="nav-sub-inner">${itemsHtml}</div></div>
    </section>`;
        }).join('') + '<div class="nav-search-empty" role="status" aria-live="polite" hidden>Tidak ada menu yang cocok.</div>';

        searchSnapshot = null;
        const search = $('#menuSearch');
        if (search && search.value) {
            filterMenu(search.value);
        }
    }

    function filterMenu(query) {
        const menu = $('#menu');
        const searchEmpty = menu.querySelector('.nav-search-empty');
        if (!searchEmpty) {
            return;
        }
        const normalizedQuery = query.trim().toLocaleLowerCase('id-ID');
        const directLinks = Array.from(menu.children).filter((child) => child.classList.contains('menu-item'));
        const groups = Array.from(menu.querySelectorAll('.nav-tree'));

        if (!normalizedQuery) {
            directLinks.forEach((link) => { link.hidden = false; });
            if (searchSnapshot) {
                searchSnapshot.forEach(({ group, wasOpen }) => {
                    group.hidden = false;
                    group.classList.toggle('open', wasOpen);
                    group.querySelector('.nav-toggle').setAttribute('aria-expanded', String(wasOpen));
                    group.querySelectorAll('.menu-item').forEach((link) => { link.hidden = false; });
                });
            } else {
                groups.forEach((group) => {
                    group.hidden = false;
                    group.querySelectorAll('.menu-item').forEach((link) => { link.hidden = false; });
                });
            }
            searchSnapshot = null;
            searchEmpty.hidden = true;
            return;
        }

        if (!searchSnapshot) {
            searchSnapshot = groups.map((group) => ({
                group,
                wasOpen: group.classList.contains('open')
            }));
        }

        directLinks.forEach((link) => {
            link.hidden = !link.textContent.toLocaleLowerCase('id-ID').includes(normalizedQuery);
        });

        groups.forEach((group) => {
            const links = Array.from(group.querySelectorAll('.menu-item'));
            const matchingLinks = links.filter((link) => link.textContent.toLocaleLowerCase('id-ID').includes(normalizedQuery));
            const hasMatches = matchingLinks.length > 0;

            group.hidden = !hasMatches;
            group.classList.toggle('open', hasMatches);
            group.querySelector('.nav-toggle').setAttribute('aria-expanded', String(hasMatches));
            links.forEach((link) => { link.hidden = !matchingLinks.includes(link); });
        });

        searchEmpty.hidden = directLinks.some((link) => !link.hidden) || groups.some((group) => !group.hidden);
    }

    async function go(id, waitForRender = false) {
        const search = $('#menuSearch');
        if (search && search.value) {
            search.value = '';
            filterMenu('');
        }
        closeMobileMenu();
        document.querySelectorAll('.menu-item').forEach((button) => {
            const active = button.dataset.id === id;
            button.classList.toggle('on', active);
            button.classList.toggle('active', active);
        });
        const activeItem = document.querySelector(`.menu-item[data-id="${id}"]`);
        const activeGroup = activeItem ? activeItem.closest('.nav-tree') : null;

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
                document.querySelectorAll('.nav-tree').forEach((group) => {
                    const isActive = group === activeGroup;
                    group.classList.toggle('open', isActive);
                    group.classList.toggle('has-active', isActive);
                    group.querySelector('.nav-toggle').setAttribute('aria-expanded', String(isActive));
                });
            });

        if (waitForRender) {
            return render;
        }
    }

    return { go, renderMenu, filterMenu };
}

export function toggleMenuGroup(button) {
    const group = button.closest('.nav-tree');
    const isOpen = group.classList.toggle('open');
    button.setAttribute('aria-expanded', String(isOpen));
}
