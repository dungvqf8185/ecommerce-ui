import { authApi } from "../api/auth.api";
import { openAuthModal, type AuthMode } from "../features/auth/auth.page";
import {
  bindLayoutChrome,
  renderLayout,
  renderPageLoading,
  syncLayoutChrome,
} from "./layout";
import { routes } from "./routes";
import { sessionStore } from "./store";

export type PageContext = {
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
};

export type AppRoute = {
  path: string;
  requiresAuth?: boolean;
  render(context: PageContext): Promise<string>;
  bind?(context: PageContext): void | (() => void) | Promise<void | (() => void)>;
};

let appRoot: HTMLElement | null = null;
let currentCleanup: (() => void) | null = null;
let shellRendered = false;

function getAuthModeFromPath(pathname: string): AuthMode | null {
  if (pathname === "/login") {
    return "login";
  }

  if (pathname === "/register") {
    return "register";
  }

  return null;
}

export function matchRoute(pathname: string, pattern: string): Record<string, string> | null {
  const pathParts = pathname.split("/").filter(Boolean);
  const patternParts = pattern.split("/").filter(Boolean);

  if (pathParts.length !== patternParts.length) {
    return null;
  }

  const params: Record<string, string> = {};

  for (let index = 0; index < patternParts.length; index += 1) {
    const patternPart = patternParts[index];
    const pathPart = pathParts[index];

    if (patternPart.startsWith(":")) {
      params[patternPart.slice(1)] = decodeURIComponent(pathPart);
      continue;
    }

    if (patternPart !== pathPart) {
      return null;
    }
  }

  return params;
}

export function navigate(path: string): void {
  const url = new URL(path, window.location.origin);
  const authMode = getAuthModeFromPath(url.pathname);

  if (authMode) {
    openAuthModal(authMode);
    return;
  }

  const match = findRoute(url.pathname);

  if (match?.route.requiresAuth && !sessionStore.getSession()) {
    openAuthModal("login");
    return;
  }

  window.history.pushState({}, "", path);
  void renderCurrentRoute();
  window.scrollTo({ top: 0 });
}

function findRoute(pathname: string): { route: AppRoute; params: Record<string, string> } | null {
  for (const route of routes) {
    const params = matchRoute(pathname, route.path);

    if (params) {
      return { route, params };
    }
  }

  return null;
}

function renderShell(content: string, refreshLayout = false): void {
  if (!appRoot) {
    return;
  }

  if (!shellRendered || refreshLayout) {
    appRoot.innerHTML = renderLayout(content);
    shellRendered = true;
    bindLayoutChrome();
    return;
  }

  const pageContent = document.querySelector<HTMLElement>("#page-content");

  if (pageContent) {
    pageContent.innerHTML = content;
    syncLayoutChrome();
  }
}

async function renderCurrentRoute(refreshLayout = false): Promise<void> {
  if (!appRoot) {
    return;
  }

  currentCleanup?.();
  currentCleanup = null;

  const authMode = getAuthModeFromPath(window.location.pathname);

  if (authMode) {
    window.history.replaceState({}, "", "/");
    await renderCurrentRoute(refreshLayout);
    openAuthModal(authMode);
    return;
  }

  const match = findRoute(window.location.pathname);

  if (!match) {
    renderShell(`
      <section class="mx-auto max-w-6xl px-4 py-10">
        <div class="rounded-lg border border-zinc-200 bg-white p-8 text-center">
          <h1 class="text-2xl font-bold text-zinc-950">Không tìm thấy trang</h1>
          <a data-link href="/" class="mt-4 inline-block cursor-pointer font-semibold text-red-600">Quay lại sản phẩm</a>
        </div>
      </section>
    `, refreshLayout);
    return;
  }

  if (match.route.requiresAuth && !sessionStore.getSession()) {
    renderShell(renderPageLoading(), refreshLayout);
    openAuthModal("login");
    return;
  }

  const context: PageContext = {
    path: window.location.pathname,
    params: match.params,
    query: new URLSearchParams(window.location.search)
  };

  renderShell(renderPageLoading(), refreshLayout);
  refreshLayout = false;

  try {
    const content = await match.route.render(context);
    renderShell(content, refreshLayout);
    const cleanup = await match.route.bind?.(context);

    if (typeof cleanup === "function") {
      currentCleanup = cleanup;
    }
  } catch {
    renderShell(`
      <section class="mx-auto max-w-6xl px-4 py-10">
        <div class="rounded-lg border border-red-200 bg-red-50 p-8 text-center text-red-700">
          Không thể tải dữ liệu trang. Vui lòng thử lại.
        </div>
      </section>
    `, refreshLayout);
  }
}

function bindNavigationEvents(): void {
  document.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const logoutButton = target.closest<HTMLButtonElement>("[data-action='logout']");

    if (logoutButton) {
      event.preventDefault();
      void authApi.logout().finally(() => {
        void renderCurrentRoute(true);
        openAuthModal("login");
      });
      return;
    }

    const link = target.closest<HTMLAnchorElement>("a[data-link]");

    if (!link) {
      return;
    }

    const url = new URL(link.href);

    if (url.origin !== window.location.origin) {
      return;
    }

    event.preventDefault();
    navigate(`${url.pathname}${url.search}`);
  });

  window.addEventListener("popstate", () => {
    void renderCurrentRoute();
  });

  window.addEventListener("app:navigate", (event) => {
    const customEvent = event as CustomEvent<{ path: string }>;
    navigate(customEvent.detail.path);
  });

  window.addEventListener("app:auth-success", () => {
    void renderCurrentRoute(true);
  });
}

export function startRouter(root: HTMLElement): void {
  appRoot = root;
  bindNavigationEvents();
  void renderCurrentRoute();
}
