import { cartApi } from "../../api/cart.api";
import { orderApi } from "../../api/order.api";
import { sessionStore } from "../../app/store";
import { renderEmptyState } from "../../shared/components/empty-state";
import { showToast } from "../../shared/components/toast";
import { formatCurrencyVnd } from "../../shared/utils/currency";
import { escapeHtml, getFormString } from "../../shared/utils/dom";
import { getProductPriceVnd } from "../../shared/utils/product-price";
import { calculateCartTotal } from "../cart/cart.page";
import {
  clearSelectedCartProductIds,
  getSelectedCartProductIds,
  hasSelectedCartProductIds,
} from "../cart/cart-selection";

function navigate(path: string): void {
  window.dispatchEvent(new CustomEvent("app:navigate", { detail: { path } }));
}

export async function renderCheckoutPage(): Promise<string> {
  const cartItems = await cartApi.listItems();
  const selectedProductIdSet = new Set(getSelectedCartProductIds());
  const items = hasSelectedCartProductIds()
    ? cartItems.filter((item) => selectedProductIdSet.has(item.productId))
    : cartItems;
  const total = calculateCartTotal(items);
  const recipientName = sessionStore.getSession()?.user.displayName ?? "";

  return `
    <section class="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_360px]">
      <div class="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <p class="text-sm font-semibold uppercase text-red-600">Thanh toán</p>
        <h1 class="mt-2 text-3xl font-bold text-zinc-950">Thông tin nhận hàng</h1>

        ${
          items.length
            ? `
              <form id="checkout-form" class="mt-6 grid gap-4">
	                <label>
	                  <span class="text-sm font-medium text-zinc-700">Người nhận</span>
	                  <input name="recipientName" value="${escapeHtml(recipientName)}" placeholder="Nhập họ tên người nhận" class="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-red-500" required />
	                </label>
	                <label>
	                  <span class="text-sm font-medium text-zinc-700">Số điện thoại</span>
	                  <input name="phone" placeholder="0123456789" class="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-red-500" required />
	                </label>
	                <label>
	                  <span class="text-sm font-medium text-zinc-700">Địa chỉ</span>
	                  <textarea name="address" rows="3" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" class="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-red-500" required></textarea>
	                </label>
                <button class="cursor-pointer rounded-md bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-400">
                  Đặt hàng
                </button>
              </form>
            `
            : renderEmptyState(
                "Chưa có sản phẩm",
                "Giỏ hàng trống nên chưa thể thanh toán.",
              )
        }
      </div>

      <aside class="h-fit rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 class="font-bold text-zinc-950">Tóm tắt đơn hàng</h2>
        <div class="mt-4 grid gap-3 text-sm text-zinc-600">
          ${items.map((item) => `<div class="flex justify-between gap-3"><span>${escapeHtml(item.product.name)} × ${item.quantity}</span><strong>${formatCurrencyVnd(getProductPriceVnd(item.product) * item.quantity)}</strong></div>`).join("")}
        </div>
        <div class="mt-4 border-t border-zinc-100 pt-4">
          <div class="flex justify-between text-lg">
            <span class="font-semibold text-zinc-700">Tổng</span>
            <strong class="text-red-600">${formatCurrencyVnd(total)}</strong>
          </div>
        </div>
      </aside>
    </section>
  `;
}

export function bindCheckoutPage(): (() => void) | void {
  const form = document.querySelector<HTMLFormElement>("#checkout-form");

  if (!form) {
    return;
  }

  const button = form.querySelector<HTMLButtonElement>("button")!;

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    button.disabled = true;

    try {
      const result = await orderApi.checkout({
        recipientName: getFormString(form, "recipientName"),
        phone: getFormString(form, "phone"),
        address: getFormString(form, "address"),
        productIds: hasSelectedCartProductIds()
          ? getSelectedCartProductIds()
          : undefined,
      });
      clearSelectedCartProductIds();
      navigate(`/orders/${result.order.id}`);
    } catch {
      showToast("Không thể tạo đơn hàng", "error");
    } finally {
      button.disabled = false;
    }
  };

  form.addEventListener("submit", handleSubmit);

  return () => {
    form.removeEventListener("submit", handleSubmit);
  };
}
