import { cartApi } from "../../api/cart.api";
import { renderEmptyState } from "../../shared/components/empty-state";
import { showToast } from "../../shared/components/toast";
import type { CartItem } from "../../shared/types/api.types";
import { formatCurrencyVnd } from "../../shared/utils/currency";
import { escapeHtml } from "../../shared/utils/dom";
import {
  getProductPriceVnd,
  renderProductPrice,
} from "../../shared/utils/product-price";
import {
  getSelectedCartProductIds,
  hasSelectedCartProductIds,
  setSelectedCartProductIds,
} from "./cart-selection";

function navigate(path: string): void {
  window.dispatchEvent(new CustomEvent("app:navigate", { detail: { path } }));
}

function clampQuantity(quantity: number, stock: number): number {
  const normalizedQuantity = Number.isFinite(quantity) ? quantity : 1;
  const maxQuantity = Math.max(1, stock);
  return Math.min(Math.max(1, normalizedQuantity), maxQuantity);
}

export function calculateCartTotal(items: CartItem[]): number {
  return items.reduce(
    (total, item) => total + getProductPriceVnd(item.product) * item.quantity,
    0,
  );
}

function renderCartRow(item: CartItem, isSelected: boolean): string {
  const quantity = clampQuantity(item.quantity, item.product.stock);
  const priceVnd = getProductPriceVnd(item.product);
  const thumbnail = item.product.thumbnail
    ? `<img src="${escapeHtml(item.product.thumbnail)}" alt="${escapeHtml(item.product.name)}" class="h-full w-full object-contain" loading="lazy" />`
    : `<div class="flex h-full w-full items-center justify-center bg-zinc-100 text-2xl font-black text-zinc-300">${escapeHtml(item.product.name.slice(0, 1).toUpperCase())}</div>`;
  const decreaseAction = quantity <= 1 ? "remove-cart-item" : "decrease-cart-item";
  const decreaseLabel = quantity <= 1 ? "Xóa sản phẩm" : "Giảm số lượng";
  const decreaseContent =
    quantity <= 1
      ? `<i aria-hidden="true" class="fa-solid fa-trash-can text-sm"></i>`
      : "-";

  return `
    <article data-cart-row data-product-id="${escapeHtml(item.productId)}" data-price-vnd="${priceVnd}" data-stock="${item.product.stock}" data-current-quantity="${quantity}" class="grid gap-4 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <div class="grid grid-cols-[auto_80px_minmax(0,1fr)] gap-4">
        <label class="flex cursor-pointer items-center self-start pt-7" aria-label="Chọn ${escapeHtml(item.product.name)}">
          <input data-cart-select-item type="checkbox" value="${escapeHtml(item.productId)}" class="h-4 w-4 cursor-pointer" ${isSelected ? "checked" : ""} />
        </label>
        <a data-link href="/products/${escapeHtml(item.product.slug)}" class="aspect-square cursor-pointer overflow-hidden rounded-md border border-zinc-200 bg-zinc-50 p-2">
          ${thumbnail}
        </a>
        <div class="min-w-0">
          <a data-link href="/products/${escapeHtml(item.product.slug)}" class="cursor-pointer font-semibold text-zinc-950 hover:text-red-600">${escapeHtml(item.product.name)}</a>
          <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-500">
            ${renderProductPrice(item.product, "text-sm font-bold text-red-600")}
            <span>· Còn ${item.product.stock}</span>
          </div>
        </div>
      </div>

      <div class="flex h-10 items-center overflow-hidden rounded-md border border-zinc-300 bg-white w-fit">
        <button type="button" data-action="${decreaseAction}" data-product-id="${escapeHtml(item.productId)}" aria-label="${decreaseLabel}" class="h-full w-10 cursor-pointer text-lg font-semibold text-zinc-700 hover:bg-zinc-100">${decreaseContent}</button>
        <input data-cart-quantity name="quantity" type="text" value="${quantity}" class="h-full w-16 border-x border-zinc-300 text-center text-sm font-semibold outline-none [appearance:textfield]" />
        <button type="button" data-action="increase-cart-item" aria-label="Tăng số lượng" class="h-full w-10 cursor-pointer text-lg font-semibold text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:text-zinc-300">+</button>
      </div>
    </article>
  `;
}

export async function renderCartPage(): Promise<string> {
  const items = await cartApi.listItems();
  const productIds = items.map((item) => item.productId);
  const hasStoredSelection = hasSelectedCartProductIds();
  const storedSelectedProductIds = getSelectedCartProductIds().filter(
    (productId) => productIds.includes(productId),
  );
  const selectedProductIds = hasStoredSelection
    ? storedSelectedProductIds
    : productIds;
  const selectedProductIdSet = new Set(selectedProductIds);
  const total = calculateCartTotal(
    items.filter((item) => selectedProductIdSet.has(item.productId)),
  );

  return `
	    <section id="cart-page" class="mx-auto max-w-6xl px-4 pb-36 pt-6 md:pb-28">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-sm font-semibold uppercase text-red-600">Giỏ hàng</p>
          <h1 class="mt-2 text-3xl font-bold text-zinc-950">Sản phẩm đã chọn</h1>
        </div>
        <a data-link href="/" class="cursor-pointer text-sm font-semibold text-red-600 hover:text-red-700">Tiếp tục mua sắm</a>
      </div>

      ${
        items.length
          ? `
            <div class="mt-6 flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-4 py-3 shadow-sm">
              <label class="flex cursor-pointer items-center gap-3 text-sm font-semibold text-zinc-700">
                <input data-cart-select-all type="checkbox" class="h-4 w-4 cursor-pointer" ${selectedProductIds.length === items.length ? "checked" : ""} />
                <span>Chọn tất cả</span>
              </label>
              <span data-cart-selected-count class="text-sm text-zinc-500">${selectedProductIds.length}/${items.length} sản phẩm</span>
            </div>
            <div class="mt-3 grid gap-3">${items.map((item) => renderCartRow(item, selectedProductIdSet.has(item.productId))).join("")}</div>
	            <aside class="fixed bottom-[86px] left-4 right-4 z-40 rounded-lg border border-zinc-200 bg-white p-4 shadow-xl md:bottom-4 md:mx-auto md:max-w-6xl">
	              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
	                <div class="flex items-center justify-between gap-4 text-lg sm:min-w-72">
	                  <span class="font-semibold text-zinc-700">Tạm tính</span>
	                  <span data-cart-total class="whitespace-nowrap font-black text-red-600">${formatCurrencyVnd(total)}</span>
	                </div>
	                <button type="button" data-action="checkout-selected" class="block w-full cursor-pointer rounded-md bg-red-600 px-4 py-3 text-center font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-400 sm:w-56" ${selectedProductIds.length ? "" : "disabled"}>
	                  Thanh toán
	                </button>
	              </div>
	            </aside>
          `
          : `<div class="mt-6">${renderEmptyState("Giỏ hàng trống", "Hãy chọn một sản phẩm để bắt đầu đặt hàng.")}</div>`
      }
    </section>
  `;
}

export function bindCartPage(): void {
  const page = document.querySelector("#cart-page");

  if (!page) {
    return;
  }

  const updateButtons = (row: HTMLElement, quantity: number): void => {
    const stock = Number(row.dataset.stock ?? "1") || 1;
    const decreaseButton = row.querySelector<HTMLButtonElement>(
      "[data-action='decrease-cart-item'], [data-action='remove-cart-item']",
    );
    const increaseButton = row.querySelector<HTMLButtonElement>(
      "[data-action='increase-cart-item']",
    );

    if (decreaseButton) {
      if (quantity <= 1) {
        decreaseButton.dataset.action = "remove-cart-item";
        decreaseButton.setAttribute("aria-label", "Xóa sản phẩm");
        decreaseButton.innerHTML = `<i aria-hidden="true" class="fa-solid fa-trash-can text-sm"></i>`;
      } else {
        decreaseButton.dataset.action = "decrease-cart-item";
        decreaseButton.setAttribute("aria-label", "Giảm số lượng");
        decreaseButton.textContent = "-";
      }
    }
    if (increaseButton) increaseButton.disabled = quantity >= stock;
  };

  const updateTotals = (): void => {
    let total = 0;
    let selectedCount = 0;
    let rowCount = 0;

    page.querySelectorAll<HTMLElement>("[data-cart-row]").forEach((row) => {
      const price = Number(row.dataset.priceVnd ?? "0") || 0;
      const quantity = Number(row.dataset.currentQuantity ?? "1") || 1;
      const subtotal = price * quantity;
      const isSelected =
        row.querySelector<HTMLInputElement>("[data-cart-select-item]")
          ?.checked ?? false;
      const subtotalElement = row.querySelector<HTMLElement>(
        "[data-cart-subtotal]",
      );

      if (subtotalElement) {
        subtotalElement.textContent = formatCurrencyVnd(subtotal);
      }

      rowCount += 1;
      if (isSelected) {
        total += subtotal;
        selectedCount += 1;
      }
      updateButtons(row, quantity);
    });

    const totalElement = page.querySelector<HTMLElement>("[data-cart-total]");
    const selectedCountElement = page.querySelector<HTMLElement>(
      "[data-cart-selected-count]",
    );
    const selectAllInput = page.querySelector<HTMLInputElement>(
      "[data-cart-select-all]",
    );
    const checkoutButton = page.querySelector<HTMLButtonElement>(
      "[data-action='checkout-selected']",
    );

    if (totalElement) {
      totalElement.textContent = formatCurrencyVnd(total);
    }

    if (selectedCountElement) {
      selectedCountElement.textContent = `${selectedCount}/${rowCount} sản phẩm`;
    }

    if (selectAllInput) {
      selectAllInput.checked = rowCount > 0 && selectedCount === rowCount;
      selectAllInput.indeterminate =
        selectedCount > 0 && selectedCount < rowCount;
    }

    if (checkoutButton) {
      checkoutButton.disabled = selectedCount === 0;
    }
  };

  const getSelectedProductIds = (): string[] =>
    Array.from(
      page.querySelectorAll<HTMLInputElement>(
        "[data-cart-select-item]:checked",
      ),
    ).map((input) => input.value);

  const persistSelection = (): void => {
    setSelectedCartProductIds(getSelectedProductIds());
    updateTotals();
  };

  const setRowQuantity = (row: HTMLElement, quantity: number): void => {
    const stock = Number(row.dataset.stock ?? "1") || 1;
    const nextQuantity = clampQuantity(quantity, stock);
    const input = row.querySelector<HTMLInputElement>("[data-cart-quantity]");

    row.dataset.currentQuantity = String(nextQuantity);

    if (input) {
      input.value = String(nextQuantity);
    }

    updateTotals();
  };

  const persistRowQuantity = async (
    row: HTMLElement,
    quantity: number,
    previousQuantity: number,
  ): Promise<void> => {
    const productId = row.dataset.productId ?? "";

    try {
      await cartApi.updateItem(productId, quantity);
      window.dispatchEvent(
        new CustomEvent("app:cart-count-delta", {
          detail: { delta: quantity - previousQuantity },
        }),
      );
    } catch {
      setRowQuantity(row, previousQuantity);
      showToast("Không thể cập nhật số lượng", "error");
    }
  };

  page.querySelectorAll<HTMLElement>("[data-cart-row]").forEach((row) => {
    updateButtons(row, Number(row.dataset.currentQuantity ?? "1") || 1);
  });
  updateTotals();

  page.addEventListener("change", (event) => {
    const input = event.target;

    if (
      input instanceof HTMLInputElement &&
      input.matches("[data-cart-select-all]")
    ) {
      page
        .querySelectorAll<HTMLInputElement>("[data-cart-select-item]")
        .forEach((itemInput) => {
          itemInput.checked = input.checked;
        });
      persistSelection();
      return;
    }

    if (
      input instanceof HTMLInputElement &&
      input.matches("[data-cart-select-item]")
    ) {
      persistSelection();
      return;
    }

    if (
      !(input instanceof HTMLInputElement) ||
      !input.matches("[data-cart-quantity]")
    ) {
      return;
    }

    const row = input.closest<HTMLElement>("[data-cart-row]");

    if (!row) {
      return;
    }

    const previousQuantity = Number(row.dataset.currentQuantity ?? "1") || 1;
    const quantity = clampQuantity(
      Number(input.value),
      Number(row.dataset.stock ?? "1") || 1,
    );

    if (quantity === previousQuantity) {
      setRowQuantity(row, quantity);
      return;
    }

    setRowQuantity(row, quantity);
    void persistRowQuantity(row, quantity, previousQuantity);
  });

  page.addEventListener("click", async (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const checkoutButton = target.closest<HTMLButtonElement>(
      "[data-action='checkout-selected']",
    );

    if (checkoutButton) {
      const selectedProductIds = getSelectedProductIds();

      if (!selectedProductIds.length) {
        showToast("Vui lòng chọn ít nhất một sản phẩm", "error");
        return;
      }

      setSelectedCartProductIds(selectedProductIds);
      navigate("/checkout");
      return;
    }

    const quantityButton = target.closest<HTMLButtonElement>(
      "[data-action='decrease-cart-item'], [data-action='increase-cart-item']",
    );

    if (quantityButton) {
      const row = quantityButton.closest<HTMLElement>("[data-cart-row]");

      if (!row) {
        return;
      }

      const previousQuantity = Number(row.dataset.currentQuantity ?? "1") || 1;
      const delta =
        quantityButton.dataset.action === "increase-cart-item" ? 1 : -1;
      const quantity = clampQuantity(
        previousQuantity + delta,
        Number(row.dataset.stock ?? "1") || 1,
      );

      if (quantity === previousQuantity) {
        updateButtons(row, previousQuantity);
        return;
      }

      setRowQuantity(row, quantity);
      void persistRowQuantity(row, quantity, previousQuantity);
      return;
    }

    const button = target.closest<HTMLButtonElement>(
      "[data-action='remove-cart-item']",
    );

    if (!button) {
      return;
    }

    const row = button.closest<HTMLElement>("[data-cart-row]");
    const productId = button.dataset.productId ?? row?.dataset.productId ?? "";

    try {
      await cartApi.removeItem(productId);
      setSelectedCartProductIds(
        getSelectedProductIds().filter(
          (selectedProductId) => selectedProductId !== productId,
        ),
      );
      window.dispatchEvent(new CustomEvent("app:cart-count-refresh"));
      showToast("Đã xóa sản phẩm khỏi giỏ", "success");
      navigate("/cart");
    } catch {
      showToast("Không thể xóa sản phẩm", "error");
    }
  });
}
