import { cartApi } from "../api/cart.api";
import { catalogApi } from "../api/catalog.api";
import { bindAuthModals, renderAuthModals } from "../features/auth/auth.page";
import {
  bindCustomSelect,
  renderCustomSelect,
  setCustomSelectOptions,
  type CustomSelectOption,
} from "../shared/components/custom-select";
import type { CartItem, Product } from "../shared/types/api.types";
import { formatCurrencyVnd } from "../shared/utils/currency";
import { escapeHtml } from "../shared/utils/dom";
import {
  getProductPriceVnd,
  renderProductPrice,
} from "../shared/utils/product-price";
import { sessionStore } from "./store";

let cartEventsBound = false;
let cartRequestId = 0;
let boundHeader: HTMLElement | null = null;
let headerCategoryOptions: CustomSelectOption[] | null = null;
let headerCategoriesRequest: Promise<void> | null = null;

function getHeaderQueryValue(name: string): string {
  return new URLSearchParams(window.location.search).get(name) ?? "";
}

function renderCartIcon(): string {
  return `
    <svg aria-hidden="true" viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M6 6h15l-1.5 8.5a2 2 0 0 1-2 1.5H9a2 2 0 0 1-2-1.6L5 3H2" stroke-linecap="round" stroke-linejoin="round"></path>
      <circle cx="9" cy="20" r="1.5"></circle>
      <circle cx="18" cy="20" r="1.5"></circle>
    </svg>
  `;
}

function renderSearchIcon(): string {
  return `<i aria-hidden="true" class="fa-solid fa-magnifying-glass"></i>`;
}

function renderUserIcon(): string {
  return `<i aria-hidden="true" class="fa-solid fa-user"></i>`;
}

function renderSearchSuggestionItems(products: Product[]): string {
  if (products.length === 0) {
    return `
      <div class="px-4 py-5 text-center text-sm text-zinc-500">
        Không tìm thấy sản phẩm phù hợp.
      </div>
    `;
  }

  return `
    <div class="grid max-h-96 overflow-y-auto">
      ${products
        .map(
          (product) => `
            <a data-link href="/products/${escapeHtml(product.slug)}" class="grid cursor-pointer grid-cols-[60px_minmax(0,1fr)] items-center gap-3  bg-white p-2 hover:bg-zinc-100">
              <div class="size-15 overflow-hidden rounded-md bg-zinc-50">
                ${
                  product.thumbnail
                    ? `<img src="${escapeHtml(product.thumbnail)}" alt="${escapeHtml(product.name)}" class="h-full w-full object-contain" loading="lazy" />`
                    : `<div class="flex h-full w-full items-center justify-center text-xs font-semibold text-zinc-400">Chưa có ảnh</div>`
                }
              </div>
              <div class="min-w-0 py-1">
                <p class="line-clamp-2 text-sm font-semibold leading-5 text-zinc-950">${escapeHtml(product.name)}</p>
                <div class="mt-1">${renderProductPrice(product, "text-sm font-bold text-red-600")}</div>
              </div>
            </a>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderCartPreviewItems(items: CartItem[]): string {
  if (items.length === 0) {
    return `
      <div class="px-4 py-5 text-center">
        <p class="font-semibold text-zinc-950">Giỏ hàng trống</p>
        <p class="mt-1 text-xs text-zinc-500">Hãy chọn một sản phẩm để bắt đầu đặt hàng.</p>
      </div>
    `;
  }

  const visibleItems = items.slice(0, 3);
  const hiddenItemCount = Math.max(0, items.length - visibleItems.length);
  const total = items.reduce(
    (sum, item) => sum + getProductPriceVnd(item.product) * item.quantity,
    0,
  );

  return `
    <div class="max-h-80 overflow-y-auto py-2">
      ${visibleItems
        .map(
          (item) => `
            <a data-link href="/products/${escapeHtml(item.product.slug)}" class="grid cursor-pointer grid-cols-[56px_minmax(0,1fr)] gap-3 px-4 py-2 hover:bg-zinc-50">
              <div class="h-14 w-14 overflow-hidden rounded-md border border-zinc-200 bg-zinc-50">
                ${
                  item.product.thumbnail
                    ? `<img src="${escapeHtml(item.product.thumbnail)}" alt="${escapeHtml(item.product.name)}" class="h-full w-full object-cover" />`
                    : `<div class="flex h-full w-full items-center justify-center text-xs font-semibold text-zinc-400">No img</div>`
                }
              </div>
              <div class="min-w-0">
                <p class="line-clamp-2 text-sm font-semibold leading-5 text-zinc-950">${escapeHtml(item.product.name)}</p>
                <div class="mt-1 flex items-center justify-between gap-3 text-xs">
                  <div class="min-w-0">${renderProductPrice(item.product, "text-xs font-bold text-red-600")}</div>
                  <span class="whitespace-nowrap text-zinc-500">x${item.quantity}</span>
                </div>
              </div>
            </a>
          `,
        )
        .join("")}
      ${
        hiddenItemCount
          ? `<p class="px-4 pb-2 pt-1 text-xs text-zinc-500">Còn ${hiddenItemCount} sản phẩm khác trong giỏ.</p>`
          : ""
      }
    </div>
    <div class="flex items-center justify-between border-t border-zinc-100 px-4 py-3 text-sm">
      <span class="font-semibold text-zinc-700">Tạm tính</span>
      <span class="font-bold text-red-600">${formatCurrencyVnd(total)}</span>
    </div>
  `;
}

function renderCartPreviewUnauthenticated(): string {
  return `
    <div class="px-4 py-5 text-center">
      <p class="font-semibold text-zinc-950">Bạn chưa đăng nhập</p>
      <p class="mt-1 text-xs text-zinc-500">Đăng nhập để xem sản phẩm trong giỏ hàng.</p>
    </div>
  `;
}

function setCartPreviewContent(content: string): void {
  const preview = document.querySelector<HTMLElement>("[data-cart-preview]");

  if (!preview) {
    return;
  }

  preview.innerHTML = content;
}

function setCartCount(count: number): void {
  document
    .querySelectorAll<HTMLElement>("[data-cart-count]")
    .forEach((badge) => {
      badge.textContent = String(count);
      badge.classList.toggle("hidden", count <= 0);
    });
}

function getRenderedCartCount(): number {
  const badge = document.querySelector<HTMLElement>("[data-cart-count]");
  return Number(badge?.textContent ?? "0") || 0;
}

async function refreshCartCount(): Promise<void> {
  const session = sessionStore.getSession();
  const requestId = ++cartRequestId;

  if (!session) {
    setCartCount(0);
    setCartPreviewContent(renderCartPreviewUnauthenticated());
    return;
  }

  try {
    const items = await cartApi.listItems();

    if (requestId === cartRequestId) {
      setCartCount(items.reduce((total, item) => total + item.quantity, 0));
      setCartPreviewContent(renderCartPreviewItems(items));
    }
  } catch {
    if (requestId === cartRequestId) {
      setCartCount(0);
      setCartPreviewContent(`
        <div class="px-4 py-5 text-center">
          <p class="font-semibold text-zinc-950">Chưa tải được giỏ hàng</p>
          <p class="mt-1 text-xs text-zinc-500">Vui lòng thử lại sau.</p>
        </div>
      `);
    }
  }
}

function setDropdownExpanded(
  root: HTMLElement | null,
  isExpanded: boolean,
): void {
  root
    ?.querySelector<HTMLElement>("[aria-expanded]")
    ?.setAttribute("aria-expanded", String(isExpanded));
  root
    ?.querySelector<HTMLElement>("[data-hover-dropdown-panel]")
    ?.classList.toggle("hidden", !isExpanded);
}

function bindHoverDropdown(root: HTMLElement | null): void {
  if (!root) {
    return;
  }

  root.addEventListener("mouseenter", () => setDropdownExpanded(root, true));
  root.addEventListener("mouseleave", () => setDropdownExpanded(root, false));
  root.addEventListener("focusin", () => setDropdownExpanded(root, true));
  root.addEventListener("focusout", () => {
    window.setTimeout(() => {
      if (!root.contains(document.activeElement)) {
        setDropdownExpanded(root, false);
      }
    }, 0);
  });
  root.addEventListener("click", (event) => {
    const target = event.target;

    if (
      target instanceof Element &&
      (target.closest("a[data-link]") ||
        target.closest("[data-action='logout']"))
    ) {
      setDropdownExpanded(root, false);

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
  });
}

function bindCartEvents(): void {
  if (cartEventsBound) {
    return;
  }

  window.addEventListener("app:cart-count-delta", (event) => {
    const customEvent = event as CustomEvent<{ delta: number }>;
    setCartCount(
      Math.max(0, getRenderedCartCount() + customEvent.detail.delta),
    );
    void refreshCartCount();
  });

  window.addEventListener("app:cart-count-refresh", () => {
    void refreshCartCount();
  });

  cartEventsBound = true;
}

async function loadHeaderCategories(): Promise<void> {
  const select = document.querySelector<HTMLElement>("#header-category-select");

  if (!select) {
    return;
  }

  try {
    if (headerCategoryOptions) {
      setCustomSelectOptions(
        select,
        headerCategoryOptions,
        getHeaderQueryValue("category"),
      );
      setMobileCategoryPanelContent();
      return;
    }

    const categories = await catalogApi.listCategories();
    const options: CustomSelectOption[] = [
      { value: "", label: "Tất cả danh mục" },
      ...categories.map((category) => ({
        value: category.slug,
        label: category.name,
      })),
    ];
    headerCategoryOptions = options;
    setCustomSelectOptions(select, options, getHeaderQueryValue("category"));
    setMobileCategoryPanelContent();
  } catch {
    const fallbackOptions = [{ value: "", label: "Danh mục" }];
    headerCategoryOptions = fallbackOptions;
    setCustomSelectOptions(select, fallbackOptions, "");
    setMobileCategoryPanelContent();
  }
}

function ensureHeaderCategoriesLoaded(): void {
  if (!headerCategoriesRequest) {
    headerCategoriesRequest = loadHeaderCategories().finally(() => {
      headerCategoriesRequest = null;
    });
  }
}

function renderMobileCategoryOptions(
  options: CustomSelectOption[] | null,
): string {
  if (!options) {
    return `<div class="px-4 py-4 text-sm text-zinc-500">Đang tải danh mục...</div>`;
  }

  return options
    .map(
      (option) => `
        <a data-link href="${option.value ? `/?category=${encodeURIComponent(option.value)}` : "/"}" class="block cursor-pointer px-4 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-red-600">
          ${escapeHtml(option.label)}
        </a>
      `,
    )
    .join("");
}

function setMobileCategoryPanelContent(): void {
  const panel = document.querySelector<HTMLElement>(
    "[data-mobile-panel='categories'] [data-mobile-panel-content]",
  );

  if (!panel) {
    return;
  }

  panel.innerHTML = renderMobileCategoryOptions(headerCategoryOptions);
}

function closeMobilePanels(): void {
  document
    .querySelectorAll<HTMLElement>("[data-mobile-panel]")
    .forEach((panel) => panel.classList.add("hidden"));
}

function toggleMobilePanel(name: string): void {
  document
    .querySelectorAll<HTMLElement>("[data-mobile-panel]")
    .forEach((panel) => {
      const shouldOpen =
        panel.dataset.mobilePanel === name &&
        panel.classList.contains("hidden");
      panel.classList.toggle("hidden", !shouldOpen);
    });
}

function buildHeaderSearchPath(form: HTMLFormElement): string {
  const formData = new FormData(form);
  const params = new URLSearchParams();
  const query = String(formData.get("q") ?? "").trim();
  const category =
    String(formData.get("category") ?? "").trim() ||
    getHeaderQueryValue("category");

  if (query) params.set("q", query);
  if (category) params.set("category", category);

  return `/${params.toString() ? `?${params.toString()}` : ""}`;
}

function dispatchAppNavigate(path: string): void {
  if (`${window.location.pathname}${window.location.search}` === path) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent("app:navigate", {
      detail: { path },
    }),
  );
}

type MobileNavItem = "home" | "categories" | "cart" | "account";

function getActiveMobileNavItem(): MobileNavItem {
  if (
    window.location.pathname === "/cart" ||
    window.location.pathname === "/checkout"
  ) {
    return "cart";
  }

  if (
    window.location.pathname === "/profile" ||
    window.location.pathname.startsWith("/orders")
  ) {
    return "account";
  }

  if (getHeaderQueryValue("category")) {
    return "categories";
  }

  return "home";
}

function getMobileNavClass(item: MobileNavItem): string {
  const baseClass =
    "flex cursor-pointer flex-col items-center gap-1 px-2 py-2.5 text-xs font-semibold";
  return `${baseClass} ${
    getActiveMobileNavItem() === item
      ? "text-red-600"
      : "text-zinc-600 hover:text-red-600"
  }`;
}

function syncMobileNavActiveState(): void {
  const activeItem = getActiveMobileNavItem();

  document
    .querySelectorAll<HTMLElement>("[data-mobile-nav-item]")
    .forEach((item) => {
      const isActive = item.dataset.mobileNavItem === activeItem;
      item.classList.toggle("text-red-600", isActive);
      item.classList.toggle("text-zinc-600", !isActive);
      item.classList.toggle("hover:text-red-600", !isActive);
      item.setAttribute("aria-current", isActive ? "page" : "false");
    });
}

export function syncLayoutChrome(): void {
  const form = document.querySelector<HTMLFormElement>("#header-filter-form");
  const searchInput = form?.querySelector<HTMLInputElement>("input[name='q']");
  const categorySelect = document.querySelector<HTMLElement>(
    "#header-category-select",
  );

  if (searchInput) {
    searchInput.value = getHeaderQueryValue("q");
  }

  if (categorySelect) {
    if (headerCategoryOptions) {
      setCustomSelectOptions(
        categorySelect,
        headerCategoryOptions,
        getHeaderQueryValue("category"),
      );
    } else {
      const input = categorySelect.querySelector<HTMLInputElement>(
        "[data-custom-select-input]",
      );

      if (input) {
        input.value = getHeaderQueryValue("category");
      }
    }
  }

  syncMobileNavActiveState();
}

export function renderLayout(content: string): string {
  const session = sessionStore.getSession();
  const searchValue = getHeaderQueryValue("q");
  const selectedCategory = getHeaderQueryValue("category");

  return `
	    <div class="min-h-[calc(100dvh+50px)] bg-slate-50 pb-20 md:pb-0">
	      <header class="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
	        <div class="mx-auto grid max-w-6xl grid-cols-[44px_minmax(0,1fr)] items-center gap-3 px-4 py-3 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-4">
	          <a data-link href="/" class="flex cursor-pointer items-center text-xl font-bold text-zinc-950">
	            <img src="/img/logo.png" alt="CellphoneShop" class="h-10 w-10 rounded-md object-contain md:hidden" />
	            <span class="hidden md:inline">Cellphone<span class="text-red-600">Shop</span></span>
	          </a>
	
	          <form id="header-filter-form" class="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
	            <div class="relative">
	              <label class="block">
	                <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">${renderSearchIcon()}</span>
	                <input name="q" value="${escapeHtml(searchValue)}" autocomplete="off" placeholder="Tìm iPhone, Samsung, MacBook..." class="h-11 w-full rounded-md border border-zinc-300 px-3 pl-10 text-sm outline-none focus:border-red-500" />
	              </label>
	              <div data-search-suggestions class="hidden absolute -left-14 right-auto top-full z-50 mt-2 w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xl md:left-0 md:right-0 md:w-auto">
	                <div data-search-suggestions-content></div>
	              </div>
	            </div>
		            ${renderCustomSelect({
                  id: "header-category-select",
                  name: "category",
                  value: selectedCategory,
                  options: [],
                  placeholder: "",
                  className: "hidden min-w-0 md:block",
                })}
	          </form>
	
	          <nav class="hidden items-center justify-end gap-4 text-sm font-medium text-zinc-600 md:flex">
            <div id="cart-preview-root" class="group relative">
              <a data-link href="/cart" title="Giỏ hàng" aria-label="Giỏ hàng" aria-expanded="false" class="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md hover:bg-zinc-100 hover:text-zinc-950 focus:bg-zinc-100 focus:text-zinc-950">
                ${renderCartIcon()}
                <span data-cart-count class="hidden absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-xs font-bold leading-none text-white">0</span>
              </a>
	              <div data-hover-dropdown-panel class="hidden absolute right-0 top-full w-80 pt-2">
                <div class="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg">
                  <div class="border-b border-zinc-100 px-4 py-3">
                    <p class="font-semibold text-zinc-950">Giỏ hàng của bạn</p>
                    <p class="text-xs text-zinc-500">Xem nhanh sản phẩm đã chọn</p>
                  </div>
                  <div data-cart-preview>
                    <div class="px-4 py-5 text-center text-sm text-zinc-500">Đang tải giỏ hàng...</div>
                  </div>
                  <div class="border-t border-zinc-100 p-3">
                    <a data-link href="/cart" class="block cursor-pointer rounded-md bg-red-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-red-700">
                      Xem giỏ hàng
                    </a>
                  </div>
                </div>
              </div>
            </div>
            ${
              session
                ? `
	                  <div id="account-menu-root" class="group relative">
	                    <button id="account-menu-button" type="button" aria-expanded="false" aria-label="Mở menu tài khoản" class="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-950 focus:bg-zinc-200 focus:text-zinc-950">
		                      ${renderUserIcon()}
	                    </button>
	                    <div id="account-menu" data-hover-dropdown-panel class="hidden absolute right-0 top-full w-56 pt-2">
                      <div class="overflow-hidden rounded-lg border border-zinc-200 bg-white py-2 shadow-lg">
                        <div class="border-b border-zinc-100 px-4 py-3">
                          <p class="truncate font-semibold text-zinc-950">${escapeHtml(session.user.displayName)}</p>
                          <p class="truncate text-xs text-zinc-500">${escapeHtml(session.user.email)}</p>
                        </div>
                        <a data-link href="/profile" class="block cursor-pointer px-4 py-2 text-zinc-700 hover:bg-zinc-50 hover:text-red-600">Trang cá nhân</a>
                        <a data-link href="/orders" class="block cursor-pointer px-4 py-2 text-zinc-700 hover:bg-zinc-50 hover:text-red-600">Đơn hàng</a>
                        <button data-action="logout" class="block w-full cursor-pointer px-4 py-2 text-left text-zinc-700 hover:bg-red-50 hover:text-red-600">Đăng xuất</button>
                      </div>
                    </div>
                  </div>
                `
                : `
                  <button type="button" data-auth-modal-open="login" class="cursor-pointer rounded-md px-3 py-2 hover:bg-zinc-100 hover:text-zinc-950">Đăng nhập</button>
                  <button type="button" data-auth-modal-open="register" class="cursor-pointer rounded-md bg-red-600 px-3 py-2 font-semibold text-white hover:bg-red-700">Đăng ký</button>
                `
            }
          </nav>
        </div>
      </header>

      <div id="page-content">
        ${content}
      </div>

	      ${renderAuthModals()}
	
	      <nav id="mobile-bottom-nav" class="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-200 bg-white shadow-[0_-8px_24px_rgba(15,23,42,0.08)] md:hidden">
	        <div data-mobile-panel="categories" class="hidden absolute inset-x-3 bottom-full mb-3 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xl">
	          <div class="border-b border-zinc-100 px-4 py-3">
	            <p class="font-semibold text-zinc-950">Danh mục</p>
	          </div>
	          <div data-mobile-panel-content class="max-h-80 overflow-y-auto">
	            ${renderMobileCategoryOptions(headerCategoryOptions)}
	          </div>
	        </div>
	        ${
            session
              ? `
	        <div data-mobile-panel="account" class="hidden absolute inset-x-3 bottom-full mb-3 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xl">
	          <div class="border-b border-zinc-100 px-4 py-3">
	            <p class="truncate font-semibold text-zinc-950">${escapeHtml(session.user.displayName)}</p>
	            <p class="truncate text-xs text-zinc-500">${escapeHtml(session.user.email)}</p>
	          </div>
	          <a data-link href="/profile" class="block cursor-pointer px-4 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-red-600">Trang cá nhân</a>
	          <a data-link href="/orders" class="block cursor-pointer px-4 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-red-600">Đơn hàng</a>
	          <button data-action="logout" class="block w-full cursor-pointer px-4 py-3 text-left text-sm font-semibold text-zinc-700 hover:bg-red-50 hover:text-red-600">Đăng xuất</button>
	        </div>
	        `
              : ""
          }
	        <div class="grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
	          <a data-link href="/" data-mobile-nav-item="home" class="${getMobileNavClass("home")}" aria-current="${getActiveMobileNavItem() === "home" ? "page" : "false"}">
	            <i aria-hidden="true" class="fa-solid fa-house text-lg"></i>
	            <span>Trang chủ</span>
	          </a>
	          <button type="button" data-mobile-nav="categories" data-mobile-nav-item="categories" class="${getMobileNavClass("categories")}" aria-current="${getActiveMobileNavItem() === "categories" ? "page" : "false"}">
	            <i aria-hidden="true" class="fa-solid fa-table-cells-large text-lg"></i>
	            <span>Danh mục</span>
	          </button>
	          <a data-link href="/cart" data-mobile-nav-item="cart" class="relative ${getMobileNavClass("cart")}" aria-current="${getActiveMobileNavItem() === "cart" ? "page" : "false"}">
	            <span class="relative">
	              <i aria-hidden="true" class="fa-solid fa-cart-shopping text-lg"></i>
	              <span data-cart-count class="hidden absolute -right-3 -top-2 min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white">0</span>
	            </span>
	            <span>Giỏ hàng</span>
	          </a>
	          <button type="button" data-mobile-nav="account" data-mobile-nav-item="account" class="${getMobileNavClass("account")}" aria-current="${getActiveMobileNavItem() === "account" ? "page" : "false"}">
	            <i aria-hidden="true" class="fa-solid fa-user text-lg"></i>
	            <span>Tài khoản</span>
	          </button>
	        </div>
	      </nav>
	    </div>
	  `;
}

export function bindLayoutChrome(): void {
  const header = document.querySelector<HTMLElement>("header");

  if (boundHeader === header) {
    syncLayoutChrome();
    return;
  }

  bindCartEvents();
  bindAuthModals();
  void refreshCartCount();
  ensureHeaderCategoriesLoaded();

  const form = document.querySelector<HTMLFormElement>("#header-filter-form");
  const searchInput = form?.querySelector<HTMLInputElement>("input[name='q']");
  const searchSuggestionPanel = form?.querySelector<HTMLElement>(
    "[data-search-suggestions]",
  );
  const searchSuggestionContent = form?.querySelector<HTMLElement>(
    "[data-search-suggestions-content]",
  );
  const categorySelect = document.querySelector<HTMLElement>(
    "#header-category-select",
  );
  const cartPreviewRoot =
    document.querySelector<HTMLElement>("#cart-preview-root");
  const menuRoot = document.querySelector<HTMLElement>("#account-menu-root");
  const mobileBottomNav =
    document.querySelector<HTMLElement>("#mobile-bottom-nav");
  let searchDebounceId: number | null = null;
  let searchSuggestionRequestId = 0;

  const setSearchSuggestionsOpen = (isOpen: boolean): void => {
    searchSuggestionPanel?.classList.toggle("hidden", !isOpen);
  };

  const closeSearchSuggestions = (): void => {
    searchSuggestionRequestId += 1;
    setSearchSuggestionsOpen(false);
  };

  const loadSearchSuggestions = async (): Promise<void> => {
    if (!form || !searchInput || !searchSuggestionContent) {
      return;
    }

    const query = searchInput.value.trim();

    if (!query) {
      closeSearchSuggestions();
      searchSuggestionContent.innerHTML = "";
      return;
    }

    const formData = new FormData(form);
    const category =
      String(formData.get("category") ?? "").trim() ||
      getHeaderQueryValue("category") ||
      undefined;
    const requestId = ++searchSuggestionRequestId;

    searchSuggestionContent.innerHTML = `
      <div class="px-4 py-5 text-center text-sm text-zinc-500">
        Đang tìm kiếm...
      </div>
    `;
    setSearchSuggestionsOpen(true);

    try {
      const productPage = await catalogApi.listProducts({
        q: query,
        category,
        page: 1,
        limit: 8,
        sort: "newest",
      });

      if (requestId !== searchSuggestionRequestId) {
        return;
      }

      searchSuggestionContent.innerHTML = renderSearchSuggestionItems(
        productPage.items,
      );
      setSearchSuggestionsOpen(true);
    } catch {
      if (requestId !== searchSuggestionRequestId) {
        return;
      }

      searchSuggestionContent.innerHTML = `
        <div class="px-4 py-5 text-center text-sm text-zinc-500">
          Chưa tải được gợi ý tìm kiếm.
        </div>
      `;
      setSearchSuggestionsOpen(true);
    }
  };

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    closeSearchSuggestions();

    if (searchDebounceId !== null) {
      window.clearTimeout(searchDebounceId);
      searchDebounceId = null;
    }

    dispatchAppNavigate(buildHeaderSearchPath(form));
  });

  searchInput?.addEventListener("input", () => {
    if (searchDebounceId !== null) {
      window.clearTimeout(searchDebounceId);
    }

    if (!searchInput.value.trim()) {
      closeSearchSuggestions();

      if (searchSuggestionContent) {
        searchSuggestionContent.innerHTML = "";
      }

      return;
    }

    if (searchSuggestionContent) {
      searchSuggestionContent.innerHTML = `
        <div class="px-4 py-5 text-center text-sm text-zinc-500">
          Đang tìm kiếm...
        </div>
      `;
      setSearchSuggestionsOpen(true);
    }

    searchDebounceId = window.setTimeout(() => {
      searchDebounceId = null;
      void loadSearchSuggestions();
    }, 250);
  });

  searchInput?.addEventListener("focus", () => {
    if (searchInput.value.trim()) {
      void loadSearchSuggestions();
    }
  });

  form?.addEventListener("focusout", () => {
    window.setTimeout(() => {
      if (!form.contains(document.activeElement)) {
        closeSearchSuggestions();
      }
    }, 100);
  });

  form?.addEventListener("click", (event) => {
    const target = event.target;

    if (
      target instanceof Element &&
      target.closest("[data-search-suggestions] a[data-link]")
    ) {
      closeSearchSuggestions();
    }
  });

  if (categorySelect) {
    bindCustomSelect(categorySelect);
  }

  categorySelect
    ?.querySelector<HTMLInputElement>("[data-custom-select-input]")
    ?.addEventListener("change", () => {
      form?.requestSubmit();
    });

  mobileBottomNav?.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const navButton = target.closest<HTMLElement>("[data-mobile-nav]");
    const link = target.closest("a[data-link]");
    const logoutButton = target.closest("[data-action='logout']");

    if (link || logoutButton) {
      closeMobilePanels();
      return;
    }

    if (!navButton) {
      return;
    }

    const navAction = navButton.dataset.mobileNav;

    if (navAction === "categories") {
      event.preventDefault();
      ensureHeaderCategoriesLoaded();
      toggleMobilePanel("categories");
      return;
    }

    if (navAction === "account") {
      event.preventDefault();

      if (!sessionStore.getSession()) {
        closeMobilePanels();
        dispatchAppNavigate("/login");
        return;
      }

      toggleMobilePanel("account");
    }
  });

  bindHoverDropdown(cartPreviewRoot);
  bindHoverDropdown(menuRoot);
  boundHeader = header;
}

export function renderPageLoading(): string {
  return `
    <section class="mx-auto max-w-6xl px-4 py-10">
      <div class="rounded-lg border border-zinc-200 bg-white p-8 text-center text-zinc-500">Đang tải dữ liệu...</div>
    </section>
  `;
}
