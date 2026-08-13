import { orderApi } from "../../api/order.api";
import { renderEmptyState } from "../../shared/components/empty-state";
import type { OrderDetail } from "../../shared/types/api.types";
import { formatCurrencyVnd } from "../../shared/utils/currency";
import { escapeHtml } from "../../shared/utils/dom";
import { renderOrderStatus } from "./order-status";

function renderOrderCard(order: OrderDetail): string {
  return `
    <article class="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <a data-link href="/orders/${escapeHtml(order.id)}" class="cursor-pointer font-bold text-zinc-950 hover:text-red-600">Đơn #${escapeHtml(order.id.slice(0, 8))}</a>
          <p class="mt-1 text-sm text-zinc-500">${new Date(order.createdAt).toLocaleString("vi-VN")}</p>
        </div>
        ${renderOrderStatus(order)}
      </div>
      <div class="mt-4 flex items-center justify-between border-t border-zinc-100 pt-4">
        <span class="text-sm text-zinc-500">${order.items.length} sản phẩm</span>
        <strong class="text-lg text-red-600">${formatCurrencyVnd(order.totalVnd)}</strong>
      </div>
    </article>
  `;
}

export async function renderOrderListPage(): Promise<string> {
  const orders = await orderApi.listOrders();

  return `
    <section class="mx-auto max-w-6xl px-4 py-6">
      <div>
        <p class="text-sm font-semibold uppercase text-red-600">Đơn hàng</p>
        <h1 class="mt-2 text-3xl font-bold text-zinc-950">Lịch sử mua hàng</h1>
      </div>

      ${
        orders.length
          ? `<div class="mt-6 grid gap-3">${orders.map(renderOrderCard).join("")}</div>`
          : `<div class="mt-6">${renderEmptyState("Chưa có đơn hàng", "Sau khi thanh toán, đơn hàng sẽ xuất hiện tại đây.")}</div>`
      }
    </section>
  `;
}
