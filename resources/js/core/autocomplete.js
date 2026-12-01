import { toast } from './ui.js';

export function pasangKombo(inp, box, o) {
  const st = { items: [], idx: -1, seq: 0, timer: null };

  const tutup = () => { st.items = []; st.idx = -1; box.innerHTML = ''; box.hidden = true; };

  const pilihItem = it => { tutup(); o.pilih(it); };

  const gambar = (kosong = '') => {
    if (!st.items.length) { box.innerHTML = kosong; box.hidden = !kosong; return; }
    box.hidden = false;
    box.innerHTML = st.items.map((it, i) =>
      `<div class="opsi${i === st.idx ? ' aktif' : ''}" data-i="${i}">${o.render(it)}</div>`).join('');
    const aktif = box.querySelector('.aktif');
    if (aktif) aktif.scrollIntoView({ block: 'nearest' });
  };

  // Hanya hasil pencarian terbaru yang ditampilkan
  const cari = q => {
    const giliran = ++st.seq;
    return o.cari(q).then(list => {
      if (giliran !== st.seq) return st.items;
      st.items = list; st.idx = -1;
      gambar(list.length ? '' : o.kosong(q));
      return list;
    }).catch(e => { toast(e.message); return []; });
  };

  inp.addEventListener('input', () => {
    if (o.onInput) o.onInput(inp.value);
    clearTimeout(st.timer);
    const q = inp.value.trim();
    if (!q) return tutup();
    st.timer = setTimeout(() => cari(q), 250);
  });

  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!st.items.length) return;
      e.preventDefault();
      const n = st.items.length;
      st.idx = e.key === 'ArrowDown' ? (st.idx + 1) % n : (st.idx <= 0 ? n - 1 : st.idx - 1);
      return gambar();
    }
    if (e.key === 'Escape') return tutup();
    if (e.key !== 'Enter') return;
    e.preventDefault();
    clearTimeout(st.timer);
    const q = inp.value.trim();
    if (!q) return;
    const dipilihPanah = st.idx >= 0 ? st.items[st.idx] : null;
    cari(q).then(list => {
      if (dipilihPanah) return pilihItem(dipilihPanah);
      if (o.exact) { const ex = o.exact(list, q); if (ex) return pilihItem(ex); }
      if (list.length === 1) return pilihItem(list[0]);
      if (o.enter) o.enter(q, list);
    });
  });

  inp.addEventListener('blur', () => setTimeout(tutup, 150));

  box.addEventListener('mousedown', e => {
    const el = e.target.closest('.opsi');
    if (!el) return;
    e.preventDefault(); // jaga fokus tetap di input
    const it = st.items[+el.dataset.i];
    if (it) pilihItem(it);
  });
}
