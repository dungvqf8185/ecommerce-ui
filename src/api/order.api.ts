import type { CheckoutInput, CheckoutResponse, OrderDetail } from "../shared/types/api.types";
import { apiClient } from "./http";

export const orderApi = {
  checkout(input: CheckoutInput): Promise<CheckoutResponse> {
    return apiClient.request<CheckoutResponse>("/orders/checkout", {
      method: "POST",
      body: input,
      auth: true
    });
  },

  listOrders(): Promise<OrderDetail[]> {
    return apiClient.request<OrderDetail[]>("/orders", { auth: true });
  },

  getOrder(id: string): Promise<OrderDetail> {
    return apiClient.request<OrderDetail>(`/orders/${encodeURIComponent(id)}`, { auth: true });
  }
};
