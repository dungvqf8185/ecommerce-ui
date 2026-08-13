import { bindCartPage, renderCartPage } from "../features/cart/cart.page";
import { bindProductDetailPage, renderProductDetailPage } from "../features/catalog/product-detail.page";
import { bindProductListPage, renderProductListPage } from "../features/catalog/product-list.page";
import { bindCheckoutPage, renderCheckoutPage } from "../features/checkout/checkout.page";
import { bindOrderDetailPage, renderOrderDetailPage } from "../features/orders/order-detail.page";
import { renderOrderListPage } from "../features/orders/order-list.page";
import { bindProfilePage, renderProfilePage } from "../features/profile/profile.page";
import type { AppRoute } from "./router";

export const routes: AppRoute[] = [
  {
    path: "/",
    render: renderProductListPage,
    bind: bindProductListPage
  },
  {
    path: "/products",
    render: renderProductListPage,
    bind: bindProductListPage
  },
  {
    path: "/products/:slug",
    render: renderProductDetailPage,
    bind: bindProductDetailPage
  },
  {
    path: "/profile",
    requiresAuth: true,
    render: renderProfilePage,
    bind: bindProfilePage
  },
  {
    path: "/cart",
    requiresAuth: true,
    render: renderCartPage,
    bind: bindCartPage
  },
  {
    path: "/checkout",
    requiresAuth: true,
    render: renderCheckoutPage,
    bind: bindCheckoutPage
  },
  {
    path: "/orders",
    requiresAuth: true,
    render: renderOrderListPage
  },
  {
    path: "/orders/:id",
    requiresAuth: true,
    render: renderOrderDetailPage,
    bind: bindOrderDetailPage
  }
];
