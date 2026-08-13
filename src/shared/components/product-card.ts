import type { Product } from "../types/api.types";
import { escapeHtml } from "../utils/dom";
import { renderProductPrice } from "../utils/product-price";

function renderProductImage(product: Product): string {
  if (product.thumbnail) {
    return `<img src="${escapeHtml(product.thumbnail)}" alt="${escapeHtml(product.name)}" class="h-full w-full object-contain" loading="lazy" />`;
  }

  return `
    <div class="flex h-full w-full items-center justify-center bg-zinc-100 text-4xl font-black text-zinc-300">
      ${escapeHtml(product.name.slice(0, 1).toUpperCase())}
    </div>
  `;
}

export function renderProductCard(product: Product): string {
  const stockLabel = product.stock > 0 ? `Còn ${product.stock}` : "Hết hàng";
  const stockTone = product.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500";
  const disabled = product.stock <= 0 ? "disabled" : "";

  return `
    <article class="group flex h-full flex-col rounded-lg border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <a data-link href="/products/${escapeHtml(product.slug)}" class="block cursor-pointer">
        <div class="aspect-square overflow-hidden rounded-t-lg bg-zinc-50 p-4">
          ${renderProductImage(product)}
        </div>
      </a>
      <div class="flex flex-1 flex-col p-4">
        <div class="flex items-start justify-between gap-3">
          <p class="text-xs font-semibold uppercase text-zinc-500">${escapeHtml(product.category.name)}</p>
          <span class="shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${stockTone}">${stockLabel}</span>
        </div>
        <a data-link href="/products/${escapeHtml(product.slug)}" class="mt-2 line-clamp-2 min-h-12 cursor-pointer font-semibold text-zinc-950 group-hover:text-red-600">
          ${escapeHtml(product.name)}
        </a>
        <div class="mt-3">${renderProductPrice(product)}</div>
        <button data-action="add-to-cart" data-product-id="${escapeHtml(product.id)}" ${disabled} class="mt-4 cursor-pointer rounded-md bg-red-600 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-400">
          Thêm vào giỏ hàng
        </button>
      </div>
    </article>
  `;
}
