import type { Product } from "../types/api.types";
import { formatCurrencyVnd } from "./currency";

export function getProductPriceVnd(product: Product): number {
  return product.salePriceVnd ?? product.priceVnd;
}

export function hasProductSalePrice(product: Product): boolean {
  return product.salePriceVnd !== null && product.salePriceVnd !== undefined;
}

export function renderProductPrice(product: Product, className = ""): string {
  const saleClassName = className || "text-lg font-bold text-red-600";

  if (!hasProductSalePrice(product)) {
    return `<p class="${saleClassName}">${formatCurrencyVnd(product.priceVnd)}</p>`;
  }

  return `
    <div class="flex flex-wrap items-baseline gap-2">
      <span class="${saleClassName}">${formatCurrencyVnd(getProductPriceVnd(product))}</span>
      <span class="text-sm font-semibold text-zinc-400 line-through">${formatCurrencyVnd(product.priceVnd)}</span>
    </div>
  `;
}
