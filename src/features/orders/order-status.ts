import type { OrderDetail, OrderStatus } from "../../shared/types/api.types";

const labelByStatus: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy"
};

const classByStatus: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-amber-50 text-amber-700",
  PAID: "bg-emerald-50 text-emerald-700",
  SHIPPING: "bg-blue-50 text-blue-700",
  DELIVERED: "bg-zinc-100 text-zinc-700",
  CANCELLED: "bg-red-50 text-red-700"
};

function isPaymentExpired(order: OrderDetail): boolean {
  if (order.status !== "PENDING_PAYMENT" || !order.payment) {
    return false;
  }

  if (order.payment.isExpired !== undefined) {
    return order.payment.isExpired;
  }

  if (!order.payment.expiresAt) {
    return false;
  }

  return new Date(order.payment.expiresAt).getTime() <= Date.now();
}

export function renderOrderStatus(order: OrderDetail): string {
  if (isPaymentExpired(order)) {
    return `<span class="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">Đã quá hạn thanh toán</span>`;
  }

  const status = order.status;
  return `<span class="rounded-full px-3 py-1 text-xs font-semibold ${classByStatus[status]}">${labelByStatus[status]}</span>`;
}
