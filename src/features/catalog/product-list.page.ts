import { cartApi } from "../../api/cart.api";
import { catalogApi } from "../../api/catalog.api";
import type { PageContext } from "../../app/router";
import { sessionStore } from "../../app/store";
import {
  bindCustomSelect,
  renderCustomSelect,
  type CustomSelectOption,
} from "../../shared/components/custom-select";
import { renderEmptyState } from "../../shared/components/empty-state";
import { renderProductCard } from "../../shared/components/product-card";
import { showToast } from "../../shared/components/toast";
import type {
  ProductPage,
  ProductQuery,
  ProductSort,
} from "../../shared/types/api.types";
import { escapeHtml, getFormString, qs } from "../../shared/utils/dom";
import { addSelectedCartProductId } from "../cart/cart-selection";

function navigate(path: string): void {
  window.dispatchEvent(new CustomEvent("app:navigate", { detail: { path } }));
}

function getProductQuery(context: PageContext): ProductQuery {
  return getProductQueryFromSearchParams(context.query);
}

function getProductQueryFromSearchParams(
  params: URLSearchParams,
): ProductQuery {
  const page = Number(params.get("page") ?? "1");
  const limit = 12;
  const category = params.get("category") ?? undefined;
  const q = params.get("q") ?? undefined;
  const sort = (params.get("sort") ?? "newest") as ProductSort;

  return { page, limit, category, q, sort };
}

function buildHomePath(params: URLSearchParams): string {
  return `/${params.toString() ? `?${params.toString()}` : ""}`;
}

function buildPagePath(query: URLSearchParams, page: number): string {
  const params = new URLSearchParams(query);

  if (page <= 1) {
    params.delete("page");
  } else {
    params.set("page", String(page));
  }

  return buildHomePath(params);
}

const sortOptions: CustomSelectOption[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá tăng dần" },
  { value: "price_desc", label: "Giá giảm dần" },
];

async function getProductListTitle(query: ProductQuery): Promise<string> {
  if (query.q) {
    return "Tìm kiếm";
  }

  const categorySlug = query.category;

  if (!categorySlug) {
    return "Sản phẩm nổi bật";
  }

  try {
    const categories = await catalogApi.listCategories();
    const selectedCategory = categories.find(
      (category) => category.slug === categorySlug,
    );

    return selectedCategory?.name ?? "Sản phẩm nổi bật";
  } catch {
    return "Sản phẩm nổi bật";
  }
}

function renderCarousel(): string {
  const slides = [
    { src: "/img/slide1.webp", alt: "Ưu đãi điện thoại chính hãng" },
    { src: "/img/slide2.webp", alt: "Laptop và tablet nổi bật" },
    { src: "/img/slide3.webp", alt: "Phụ kiện công nghệ đang khuyến mãi" },
  ];

  return `
    <div id="home-carousel" class="relative overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
      <div data-carousel-track class="flex transition-transform duration-500 ease-out">
        ${slides
          .map(
            (slide) => `
              <div class="min-w-full">
                <img src="${slide.src}" alt="${slide.alt}" class="aspect-[16/5] w-full object-cover" />
              </div>
            `,
          )
          .join("")}
      </div>

      <button type="button" data-carousel-prev aria-label="Ảnh trước" title="Ảnh trước" class="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-zinc-950 shadow hover:bg-white">
        <i aria-hidden="true" class="fa-solid fa-chevron-left"></i>
      </button>
      <button type="button" data-carousel-next aria-label="Ảnh sau" title="Ảnh sau" class="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-zinc-950 shadow hover:bg-white">
        <i aria-hidden="true" class="fa-solid fa-chevron-right"></i>
      </button>

      <div class="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
        ${slides
          .map(
            (_, index) => `
              <button type="button" data-carousel-dot="${index}" aria-label="Chuyển tới ảnh ${index + 1}" class="h-2.5 w-2.5 cursor-pointer rounded-full bg-white/70 ring-1 ring-zinc-900/10"></button>
            `,
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderProductResults(
  productPage: ProductPage,
  query: URLSearchParams,
): string {
  const productCards = productPage.items.map(renderProductCard).join("");
  const totalPages = Math.max(productPage.totalPages, 1);
  const currentPage = Math.min(Math.max(productPage.page, 1), totalPages);
  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;
  const previousHref = hasPrevious
    ? buildPagePath(query, currentPage - 1)
    : buildPagePath(query, currentPage);
  const nextHref = hasNext
    ? buildPagePath(query, currentPage + 1)
    : buildPagePath(query, currentPage);

  return `
    <div class="mt-5 text-sm text-zinc-500">
      <span>${productPage.total} sản phẩm</span>
    </div>

    ${
      productPage.items.length
        ? `<div class="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">${productCards}</div>`
        : `<div class="mt-4">${renderEmptyState("Không có sản phẩm", "Thử đổi từ khóa hoặc danh mục khác.")}</div>`
    }

    <div class="mt-6 flex justify-center">
      <div class="inline-flex h-10 items-center overflow-hidden rounded-md border border-zinc-300 bg-white text-sm font-semibold text-zinc-700 shadow-sm">
        <a data-link href="${previousHref}" aria-label="Trang trước" class="inline-flex h-10 w-10 cursor-pointer items-center justify-center border-r border-zinc-200 ${hasPrevious ? "hover:bg-zinc-50 hover:text-red-600" : "pointer-events-none text-zinc-300"}">
          <i aria-hidden="true" class="fa-solid fa-chevron-left"></i>
        </a>
        <div class="flex h-10 items-center gap-1 px-3">
          <input data-page-input type="text" inputmode="numeric" pattern="[0-9]*" value="${currentPage}" data-current-page="${currentPage}" data-total-pages="${totalPages}" aria-label="Trang hiện tại" class="h-7 w-10 rounded border border-zinc-200 text-center text-sm font-bold text-zinc-950 outline-none focus:border-red-500" />
          <span class="text-zinc-400">/</span>
          <span>${totalPages}</span>
        </div>
        <a data-link href="${nextHref}" aria-label="Trang sau" class="inline-flex h-10 w-10 cursor-pointer items-center justify-center border-l border-zinc-200 ${hasNext ? "hover:bg-zinc-50 hover:text-red-600" : "pointer-events-none text-zinc-300"}">
          <i aria-hidden="true" class="fa-solid fa-chevron-right"></i>
        </a>
      </div>
    </div>
  `;
}

export async function renderProductListPage(
  context: PageContext,
): Promise<string> {
  const query = getProductQuery(context);
  const [productPage, title] = await Promise.all([
    catalogApi.listProducts(query),
    getProductListTitle(query),
  ]);

  return `
    <section id="product-list-page" class="mx-auto max-w-6xl px-4 py-6">
      ${context.path === "/" ? renderCarousel() : ""}

      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 class="mt-5 text-3xl font-bold text-zinc-950">${escapeHtml(title)}</h1>
          <p class="mt-2 text-sm text-zinc-500">Điện thoại, laptop, tablet, đồng hồ thông minh và phụ kiện.</p>
        </div>
        <form id="product-sort-form" class="flex items-center gap-2">
          <span class="text-sm font-medium text-zinc-600">Sắp xếp</span>
          ${renderCustomSelect({
            id: "product-sort-select",
            name: "sort",
            value: query.sort ?? "newest",
            options: sortOptions,
            placeholder: "Sắp xếp",
            className: "w-40",
            buttonClassName:
              "flex h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-zinc-300 bg-white px-3 text-left text-sm outline-none focus:border-red-500",
          })}
        </form>
      </div>

      <div data-product-results>
        ${renderProductResults(productPage, context.query)}
      </div>
    </section>
  `;
}

function bindCarousel(): (() => void) | null {
  const carousel = document.querySelector<HTMLElement>("#home-carousel");
  const track = carousel?.querySelector<HTMLElement>("[data-carousel-track]");
  const dots = Array.from(
    carousel?.querySelectorAll<HTMLButtonElement>("[data-carousel-dot]") ?? [],
  );

  if (!carousel || !track || dots.length === 0) {
    return null;
  }

  let activeIndex = 0;
  let trackIndex = 1;
  let isAnimating = false;
  let intervalId: number | null = null;
  let shouldRestartAuto = false;

  const moveTrackWithoutTransition = (index: number) => {
    trackIndex = index;
    track.style.transition = "none";
    track.style.transform = `translateX(-${trackIndex * 100}%)`;
    void track.offsetWidth;
    track.style.transition = "";
  };

  if (dots.length > 1) {
    const firstSlide = track.firstElementChild;
    const lastSlide = track.lastElementChild;

    if (firstSlide && lastSlide) {
      track.prepend(lastSlide.cloneNode(true));
      track.append(firstSlide.cloneNode(true));
      moveTrackWithoutTransition(1);
    }
  }

  const updateDots = () => {
    dots.forEach((dot, dotIndex) => {
      const isActive = dotIndex === activeIndex;
      dot.classList.toggle("w-7", isActive);
      dot.classList.toggle("bg-red-600", isActive);
      dot.classList.toggle("bg-white/70", !isActive);
      dot.setAttribute("aria-current", isActive ? "true" : "false");
    });
  };

  const jumpTrack = (index: number) => {
    moveTrackWithoutTransition(index);
  };

  const stopAuto = () => {
    if (intervalId === null) {
      return;
    }

    window.clearInterval(intervalId);
    intervalId = null;
  };

  const startAuto = () => {
    if (dots.length <= 1 || intervalId !== null) {
      return;
    }

    intervalId = window.setInterval(() => {
      if (!isAnimating) {
        showSlide(activeIndex + 1, trackIndex + 1);
      }
    }, 5000);
  };

  const showSlide = (
    index: number,
    nextTrackIndex = index + 1,
    isManual = false,
  ) => {
    if (isAnimating) {
      return;
    }

    if (dots.length <= 1) {
      activeIndex = 0;
      updateDots();
      return;
    }

    if (nextTrackIndex === trackIndex) {
      return;
    }

    if (isManual) {
      stopAuto();
      shouldRestartAuto = true;
    }

    activeIndex = (index + dots.length) % dots.length;
    trackIndex = nextTrackIndex;
    isAnimating = true;
    track.style.transform = `translateX(-${trackIndex * 100}%)`;
    updateDots();
  };

  carousel
    .querySelector<HTMLButtonElement>("[data-carousel-prev]")
    ?.addEventListener("click", () =>
      showSlide(activeIndex - 1, trackIndex - 1, true),
    );
  carousel
    .querySelector<HTMLButtonElement>("[data-carousel-next]")
    ?.addEventListener("click", () =>
      showSlide(activeIndex + 1, trackIndex + 1, true),
    );
  dots.forEach((dot, index) =>
    dot.addEventListener("click", () => showSlide(index, index + 1, true)),
  );
  track.addEventListener("transitionend", (event) => {
    if (event.target !== track) {
      return;
    }

    if (trackIndex === 0) {
      activeIndex = dots.length - 1;
      jumpTrack(dots.length);
    } else if (trackIndex === dots.length + 1) {
      activeIndex = 0;
      jumpTrack(1);
    }

    updateDots();
    isAnimating = false;

    if (shouldRestartAuto) {
      shouldRestartAuto = false;
      startAuto();
    }
  });
  updateDots();
  startAuto();

  return stopAuto;
}

export function bindProductListPage(context: PageContext): (() => void) | void {
  const form = qs<HTMLFormElement>("#product-sort-form");
  const page = qs<HTMLElement>("#product-list-page");
  const sortSelect = page.querySelector<HTMLElement>("#product-sort-select");
  const carouselCleanup = bindCarousel();
  let currentQuery = new URLSearchParams(context.query);
  let sortRequestId = 0;

  if (sortSelect) {
    bindCustomSelect(sortSelect);
  }

  form.addEventListener("change", async (event) => {
    event.preventDefault();
    const params = new URLSearchParams(currentQuery);
    const sort = getFormString(form, "sort");
    const results = page.querySelector<HTMLElement>("[data-product-results]");
    const requestId = ++sortRequestId;

    params.delete("page");
    if (sort && sort !== "newest") params.set("sort", sort);
    else params.delete("sort");

    window.history.pushState({}, "", buildHomePath(params));
    currentQuery = params;

    if (!results) {
      return;
    }

    results.classList.add("pointer-events-none", "opacity-60");

    try {
      const productPage = await catalogApi.listProducts(
        getProductQueryFromSearchParams(params),
      );

      if (requestId === sortRequestId) {
        results.innerHTML = renderProductResults(productPage, params);
      }
    } catch {
      if (requestId === sortRequestId) {
        showToast("Không thể sắp xếp sản phẩm", "error");
      }
    } finally {
      if (requestId === sortRequestId) {
        results.classList.remove("pointer-events-none", "opacity-60");
      }
    }
  });

  const normalizePageInput = (pageInput: HTMLInputElement) => {
    if (!pageInput) {
      return;
    }

    const totalPages = Number(pageInput.dataset.totalPages ?? "1") || 1;
    const digits = pageInput.value.replace(/\D/g, "");

    if (!digits) {
      pageInput.value = "";
      return;
    }

    pageInput.value = String(Math.min(Math.max(Number(digits), 1), totalPages));
  };

  const submitPageInput = (pageInput: HTMLInputElement) => {
    if (!pageInput) {
      return;
    }

    normalizePageInput(pageInput);

    const currentPage = Number(pageInput.dataset.currentPage ?? "1") || 1;
    const nextPage = Number(pageInput.value || currentPage);
    pageInput.value = String(nextPage);

    if (nextPage !== currentPage) {
      navigate(buildPagePath(currentQuery, nextPage));
    }
  };

  page.addEventListener("input", (event) => {
    const target = event.target;

    if (
      target instanceof HTMLInputElement &&
      target.matches("[data-page-input]")
    ) {
      normalizePageInput(target);
    }
  });
  page.addEventListener("focusout", (event) => {
    const target = event.target;

    if (
      target instanceof HTMLInputElement &&
      target.matches("[data-page-input]")
    ) {
      submitPageInput(target);
    }
  });
  page.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const target = event.target;

      if (
        !(target instanceof HTMLInputElement) ||
        !target.matches("[data-page-input]")
      ) {
        return;
      }

      event.preventDefault();
      submitPageInput(target);
    }
  });

  page.addEventListener("click", async (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const button = target.closest<HTMLButtonElement>(
      "[data-action='add-to-cart']",
    );

    if (!button) {
      return;
    }

    if (!sessionStore.getSession()) {
      navigate("/login");
      return;
    }

    button.disabled = true;

    try {
      const productId = button.dataset.productId ?? "";
      await cartApi.addItem({
        productId,
        quantity: 1,
      });
      addSelectedCartProductId(productId);
      window.dispatchEvent(
        new CustomEvent("app:cart-count-delta", { detail: { delta: 1 } }),
      );
      showToast("Đã thêm sản phẩm vào giỏ hàng", "success");
    } catch {
      showToast("Không thể thêm sản phẩm vào giỏ hàng", "error");
    } finally {
      button.disabled = false;
    }
  });

  return () => {
    carouselCleanup?.();
  };
}
