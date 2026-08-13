import { catalogApi } from "../../api/catalog.api";
import { cartApi } from "../../api/cart.api";
import type { PageContext } from "../../app/router";
import { sessionStore } from "../../app/store";
import { showToast } from "../../shared/components/toast";
import type { Product } from "../../shared/types/api.types";
import { escapeHtml } from "../../shared/utils/dom";
import { renderProductPrice } from "../../shared/utils/product-price";
import { addSelectedCartProductId } from "../cart/cart-selection";

function navigate(path: string): void {
  window.dispatchEvent(new CustomEvent("app:navigate", { detail: { path } }));
}

function getProductImages(product: Product): string[] {
  return (product.images ?? []).slice(0, 5);
}

function renderImagePlaceholder(product: Product, className = "text-7xl"): string {
  return `
    <div class="flex aspect-[2/1] w-full items-center justify-center bg-zinc-100 ${className} font-black text-zinc-300">
      ${escapeHtml(product.name.slice(0, 1).toUpperCase())}
    </div>
  `;
}

function renderImageGallery(product: Product): string {
  const images = getProductImages(product);

  if (images.length === 0) {
    return renderImagePlaceholder(product);
  }

  return `
    <div class="grid gap-4">
      <div class="relative aspect-[2/1] overflow-hidden rounded-md bg-white">
        <div data-product-gallery-track class="flex h-full transition-transform duration-500 ease-out">
          ${images
            .map(
              (image, index) => `
                <div class="h-full min-w-full">
                  <img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)} ${index + 1}" class="h-full w-full object-contain" />
                </div>
              `,
            )
            .join("")}
        </div>
        ${
          images.length > 1
            ? `
              <button type="button" data-product-gallery-prev aria-label="Ảnh trước" title="Ảnh trước" class="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-zinc-950 shadow ring-1 ring-zinc-900/10 hover:bg-white hover:text-red-600">
                <i aria-hidden="true" class="fa-solid fa-chevron-left"></i>
              </button>
              <button type="button" data-product-gallery-next aria-label="Ảnh sau" title="Ảnh sau" class="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-zinc-950 shadow ring-1 ring-zinc-900/10 hover:bg-white hover:text-red-600">
                <i aria-hidden="true" class="fa-solid fa-chevron-right"></i>
              </button>
            `
            : ""
        }
      </div>
      <div class="grid grid-cols-5 gap-2">
        ${images
          .map(
            (image, index) => `
              <button type="button" data-product-gallery-thumb data-image-index="${index}" data-image-src="${escapeHtml(image)}" aria-label="Xem ảnh ${index + 1}" aria-current="${index === 0 ? "true" : "false"}" class="aspect-square cursor-pointer overflow-hidden rounded-md border bg-white p-1 ${index === 0 ? "border-red-600 ring-1 ring-red-600" : "border-zinc-200 hover:border-red-300"}">
                <img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)} ${index + 1}" class="h-full w-full object-contain" />
              </button>
            `,
          )
          .join("")}
      </div>
    </div>
  `;
}

export async function renderProductDetailPage(context: PageContext): Promise<string> {
  const product = await catalogApi.getProduct(context.params.slug);
  const stockTone = product.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500";
  const stockLabel = product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Hết hàng";

  return `
    <section class="mx-auto max-w-6xl px-4 py-6">
      <nav aria-label="Đường dẫn" class="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <a data-link href="/" class="cursor-pointer text-zinc-500 hover:text-red-600">Trang chủ</a>
        <span class="text-zinc-300">/</span>
        <a data-link href="/?category=${escapeHtml(product.category.slug)}" class="cursor-pointer text-zinc-500 hover:text-red-600">${escapeHtml(product.category.name)}</a>
        <span class="text-zinc-300">/</span>
        <span class="text-zinc-950">${escapeHtml(product.name)}</span>
      </nav>

      <div class="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div class="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          ${renderImageGallery(product)}
        </div>

        <div class="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <p class="text-sm font-semibold uppercase text-red-600">${escapeHtml(product.category.name)}</p>
          <h1 class="mt-3 text-3xl font-bold text-zinc-950">${escapeHtml(product.name)}</h1>
          <div class="mt-4">${renderProductPrice(product, "text-3xl font-black text-red-600")}</div>
          <span class="mt-4 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${stockTone}">${stockLabel}</span>

          <div class="mt-6 grid gap-3">
            <button id="add-to-cart-button" data-product-id="${escapeHtml(product.id)}" ${product.stock <= 0 ? "disabled" : ""} class="cursor-pointer rounded-md bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-400">
              Thêm vào giỏ hàng
            </button>
            <a data-link href="/cart" class="cursor-pointer rounded-md border border-zinc-300 px-4 py-3 text-center font-semibold text-zinc-800 hover:border-red-600 hover:text-red-600">
              Xem giỏ hàng
            </a>
          </div>

          <div class="mt-6 rounded-md bg-slate-50 p-4 text-sm text-zinc-600">
            Bảo hành chính hãng, hỗ trợ thanh toán chuyển khoản qua mã đơn hàng.
          </div>
        </div>
      </div>
    </section>
  `;
}

export function bindProductDetailPage(): void {
  const button = document.querySelector<HTMLButtonElement>("#add-to-cart-button");
  const galleryTrack = document.querySelector<HTMLElement>("[data-product-gallery-track]");
  const previousGalleryButton = document.querySelector<HTMLButtonElement>(
    "[data-product-gallery-prev]",
  );
  const nextGalleryButton = document.querySelector<HTMLButtonElement>(
    "[data-product-gallery-next]",
  );
  const galleryButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-product-gallery-thumb]"),
  );
  let activeGalleryIndex = galleryButtons.findIndex(
    (galleryButton) => galleryButton.getAttribute("aria-current") === "true",
  );
  let galleryTrackIndex = activeGalleryIndex + 1;
  let isGalleryAnimating = false;

  if (activeGalleryIndex < 0) {
    activeGalleryIndex = 0;
    galleryTrackIndex = 1;
  }

  const moveGalleryTrackWithoutTransition = (index: number) => {
    if (!galleryTrack) {
      return;
    }

    galleryTrackIndex = index;
    galleryTrack.style.transition = "none";
    galleryTrack.style.transform = `translateX(-${galleryTrackIndex * 100}%)`;
    void galleryTrack.offsetWidth;
    galleryTrack.style.transition = "";
  };

  if (galleryTrack && galleryButtons.length > 1) {
    const firstSlide = galleryTrack.firstElementChild;
    const lastSlide = galleryTrack.lastElementChild;

    if (firstSlide && lastSlide) {
      galleryTrack.prepend(lastSlide.cloneNode(true));
      galleryTrack.append(firstSlide.cloneNode(true));
      moveGalleryTrackWithoutTransition(1);
    }
  }

  const updateGalleryButtons = () => {
    galleryButtons.forEach((item, itemIndex) => {
      const isActive = itemIndex === activeGalleryIndex;
      item.setAttribute("aria-current", String(isActive));
      item.classList.toggle("border-red-600", isActive);
      item.classList.toggle("ring-1", isActive);
      item.classList.toggle("ring-red-600", isActive);
      item.classList.toggle("border-zinc-200", !isActive);
    });
  };

  const jumpGalleryTrack = (index: number) => {
    moveGalleryTrackWithoutTransition(index);
  };

  const showGalleryImage = (imageIndex: number, nextTrackIndex = imageIndex + 1) => {
    if (!galleryTrack || galleryButtons.length === 0 || isGalleryAnimating) {
      return;
    }

    if (galleryButtons.length === 1) {
      activeGalleryIndex = 0;
      updateGalleryButtons();
      return;
    }

    if (nextTrackIndex === galleryTrackIndex) {
      return;
    }

    activeGalleryIndex = (imageIndex + galleryButtons.length) % galleryButtons.length;
    galleryTrackIndex = nextTrackIndex;
    isGalleryAnimating = true;
    galleryTrack.style.transform = `translateX(-${galleryTrackIndex * 100}%)`;
    updateGalleryButtons();
  };

  galleryButtons.forEach((galleryButton) => {
    galleryButton.addEventListener("click", () => {
      const imageIndex = Number(galleryButton.dataset.imageIndex);

      if (!Number.isInteger(imageIndex)) {
        return;
      }

      showGalleryImage(imageIndex);
    });
  });
  previousGalleryButton?.addEventListener("click", () =>
    showGalleryImage(activeGalleryIndex - 1, galleryTrackIndex - 1),
  );
  nextGalleryButton?.addEventListener("click", () =>
    showGalleryImage(activeGalleryIndex + 1, galleryTrackIndex + 1),
  );
  galleryTrack?.addEventListener("transitionend", (event) => {
    if (event.target !== galleryTrack) {
      return;
    }

    if (galleryTrackIndex === 0) {
      activeGalleryIndex = galleryButtons.length - 1;
      jumpGalleryTrack(galleryButtons.length);
    } else if (galleryTrackIndex === galleryButtons.length + 1) {
      activeGalleryIndex = 0;
      jumpGalleryTrack(1);
    }

    updateGalleryButtons();
    isGalleryAnimating = false;
  });

  if (!button) {
    return;
  }

  button.addEventListener("click", async () => {
    if (!sessionStore.getSession()) {
      navigate("/login");
      return;
    }

    button.disabled = true;

    try {
      const productId = button.dataset.productId ?? "";
      await cartApi.addItem({
        productId,
        quantity: 1
      });
      addSelectedCartProductId(productId);
      window.dispatchEvent(new CustomEvent("app:cart-count-delta", { detail: { delta: 1 } }));
      showToast("Đã thêm sản phẩm vào giỏ hàng", "success");
    } catch {
      showToast("Không thể thêm sản phẩm vào giỏ hàng", "error");
    } finally {
      button.disabled = false;
    }
  });
}
