import type { CartItem, CartItemInput } from "../shared/types/api.types";
import { apiClient } from "./http";

export const cartApi = {
  listItems(): Promise<CartItem[]> {
    return apiClient.request<CartItem[]>("/cart/items", { auth: true });
  },

  addItem(input: CartItemInput): Promise<CartItem> {
    return apiClient.request<CartItem>("/cart/items", {
      method: "POST",
      body: input,
      auth: true
    });
  },

  updateItem(productId: string, quantity: number): Promise<CartItem> {
    return apiClient.request<CartItem>(`/cart/items/${encodeURIComponent(productId)}`, {
      method: "PATCH",
      body: { quantity },
      auth: true
    });
  },

  removeItem(productId: string): Promise<void> {
    return apiClient.request<void>(`/cart/items/${encodeURIComponent(productId)}`, {
      method: "DELETE",
      auth: true
    });
  }
};
