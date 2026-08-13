import { orderApi } from "../../api/order.api";
import type { PageContext } from "../../app/router";
import type { OrderDetail, OrderItem } from "../../shared/types/api.types";
import { formatCurrencyVnd } from "../../shared/utils/currency";
import { escapeHtml } from "../../shared/utils/dom";
import { bindPaymentCountdowns } from "../../shared/utils/payment-countdown";
import { renderOrderStatus } from "./order-status";

function navigate(path: string): void {
  window.dispatchEvent(new CustomEvent("app:navigate", { detail: { path } }));
}

function renderOrderItem(item: OrderItem): string {
  return `
    <div class="flex justify-between gap-4 border-b border-zinc-100 py-3 last:border-b-0">
      <div>
        <a data-link href="/products/${escapeHtml(item.productSlug)}" class="cursor-pointer font-semibold text-zinc-950 hover:text-red-600">${escapeHtml(item.productName)}</a>
        <p class="mt-1 text-sm text-zinc-500">${formatCurrencyVnd(item.priceVndSnapshot)} × ${item.quantity}</p>
      </div>
      <strong class="text-red-600">${formatCurrencyVnd(item.priceVndSnapshot * item.quantity)}</strong>
    </div>
  `;
}

function renderArrowLeftIcon(): string {
  return `<i aria-hidden="true" class="fa-solid fa-chevron-left"></i>`;
}

function renderPayment(order: OrderDetail): string {
  if (!order.payment) {
    return `<p class="text-sm text-zinc-500">Thông tin thanh toán sẽ xuất hiện sau khi đặt hàng.</p>`;
  }

  if (order.status !== "PENDING_PAYMENT") {
    const statusMessage =
      order.status === "PAID"
        ? "Đơn hàng sẽ được giao đến trong 3-5 ngày tiếp theo."
        : order.status === "SHIPPING"
          ? "Đơn hàng đang được giao đến bạn."
          : order.status === "DELIVERED"
            ? "Đơn hàng đã được giao."
            : "Đơn hàng đã được hủy.";

    return `
      <div data-payment-box class="text-sm text-emerald-900">
        <p>Mã thanh toán: <strong>${escapeHtml(order.payment.paymentCode)}</strong></p>
        <p class="mt-3 font-semibold">Đã thanh toán</p>
        <p class="mt-1">${statusMessage}</p>
      </div>
    `;
  }

  const expiresAt = order.payment.expiresAt
    ? new Date(order.payment.expiresAt)
    : null;
  const isExpired =
    order.payment.isExpired ??
    (expiresAt ? expiresAt.getTime() <= Date.now() : false);

  return `
    <div data-payment-box class="grid gap-5 text-sm md:grid-cols-[minmax(260px,360px)_1fr] md:items-center">
      ${
        !isExpired && order.payment.qrUrl
          ? `<img data-payment-qr src="${escapeHtml(order.payment.qrUrl)}" alt="QR thanh toán" class="aspect-square w-full max-w-sm rounded-md border border-zinc-200 bg-white object-contain p-3" />`
          : ""
      }
      <div>
        <p>Mã thanh toán: <strong>${escapeHtml(order.payment.paymentCode)}</strong></p>
        ${
          expiresAt
            ? `<p class="mt-2">Mã QR có hiệu lực trong: <strong data-payment-countdown data-payment-expires-at="${escapeHtml(order.payment.expiresAt!)}"></strong></p>`
            : ""
        }
        <p class="mt-2 font-semibold text-zinc-950">Tổng thanh toán: ${formatCurrencyVnd(order.totalVnd)}</p>
        <p data-payment-expired-message class="${isExpired ? "" : "hidden "}mt-4 rounded-md bg-red-50 px-3 py-2 font-semibold text-red-700">Đơn hàng đã hết hạn thanh toán.</p>
      </div>
    </div>
  `;
}

export async function renderOrderDetailPage(
  context: PageContext,
): Promise<string> {
  const order = await orderApi.getOrder(context.params.id);

  return `
    <section id="order-detail-page" data-order-status="${escapeHtml(order.status)}" class="mx-auto max-w-6xl px-4 py-6">
      <a data-link href="/orders" class="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-red-600 hover:text-red-700">
        ${renderArrowLeftIcon()}
        <span>Quay lại đơn hàng</span>
      </a>

      <div class="mt-5 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div class="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <div class="flex flex-col gap-3 border-b border-zinc-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p class="text-sm font-semibold uppercase text-red-600">Chi tiết đơn hàng</p>
              <h1 class="mt-2 text-2xl font-bold text-zinc-950">Đơn #${escapeHtml(order.id.slice(0, 8))}</h1>
              <p class="mt-1 text-sm text-zinc-500">${new Date(order.createdAt).toLocaleString("vi-VN")}</p>
            </div>
            ${renderOrderStatus(order)}
          </div>

          <div class="mt-4">
            ${order.items.map(renderOrderItem).join("")}
          </div>

          <div class="mt-5 border-t border-zinc-100 pt-5">
            <div class="flex justify-between text-lg">
              <span class="font-semibold text-zinc-700">Tổng</span>
              <strong class="text-red-600">${formatCurrencyVnd(order.totalVnd)}</strong>
            </div>
          </div>

          <div class="mt-6 border-t border-zinc-100 pt-5">
            <h2 class="font-bold text-zinc-950">Người nhận</h2>
            <div class="mt-3 text-sm text-zinc-600">
              <p><strong>${escapeHtml(order.recipientName)}</strong></p>
              <p class="mt-1">${escapeHtml(order.phone)}</p>
              <p class="mt-1">${escapeHtml(order.address)}</p>
            </div>
          </div>

        </div>

        <aside class="h-fit rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 class="font-bold text-zinc-950">Thanh toán</h2>
          <div class="mt-3">
            ${renderPayment(order)}
          </div>

          
        </aside>
      </div>
    </section>
  `;
}

export function bindOrderDetailPage(context: PageContext): (() => void) | void {
  const page = document.querySelector<HTMLElement>("#order-detail-page");
  const countdownCleanup = bindPaymentCountdowns(page ?? document);

  if (!page || page.dataset.orderStatus !== "PENDING_PAYMENT") {
    return countdownCleanup;
  }

  const intervalId = window.setInterval(async () => {
    try {
      const order = await orderApi.getOrder(context.params.id);

      if (order.status !== "PENDING_PAYMENT") {
        window.clearInterval(intervalId);
        navigate(`/orders/${order.id}`);
      }
    } catch {
      window.clearInterval(intervalId);
    }
  }, 5000);

  return () => {
    countdownCleanup();
    window.clearInterval(intervalId);
  };
}
