import type { Category, Product, ProductPage, ProductQuery } from "../shared/types/api.types";
import { buildQueryString } from "../shared/utils/query-string";
import { apiClient } from "./http";

export const catalogApi = {
  listCategories(): Promise<Category[]> {
    return apiClient.request<Category[]>("/categories");
  },

  listProducts(params: ProductQuery = {}): Promise<ProductPage> {
    return apiClient.request<ProductPage>(`/products${buildQueryString(params)}`);
  },

  getProduct(slug: string): Promise<Product> {
    return apiClient.request<Product>(`/products/${encodeURIComponent(slug)}`);
  }
};
