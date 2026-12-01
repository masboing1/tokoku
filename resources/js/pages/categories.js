import { runtime } from '../core/runtime.js';
export function halKategori() {
  runtime.PRODUK_TAB = 'kategori';
  return runtime.halProduk();
}
