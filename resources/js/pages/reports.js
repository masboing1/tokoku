export async function halLaporan() {
  $('#view').innerHTML = `
    <div style="display:flex;gap:6px"><button class="btn sm pri" id="tabStok" onclick="tabLaporan('stok')">Stok</button>
      <button class="btn sm" id="tabLaba" onclick="tabLaporan('laba')">Laba rugi</button></div>
    <div id="isiLaporan"></div>`;
  tabLaporan('stok');
}
