import { authApi } from "../../api/auth.api";
import { ApiError } from "../../api/http";
import { getFormString } from "../../shared/utils/dom";

export type AuthMode = "login" | "register";

let authModalEventsBound = false;

function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Không thể xử lý yêu cầu, vui lòng thử lại";
}

function renderAuthForm(mode: AuthMode): string {
  const isRegister = mode === "register";
  const title = isRegister ? "Đăng ký" : "Đăng nhập";
  const switchText = isRegister ? "Đã có tài khoản?" : "Chưa có tài khoản?";
  const switchMode: AuthMode = isRegister ? "login" : "register";
  const switchAction = isRegister ? "Đăng nhập" : "Đăng ký";

  return `
    <section data-auth-modal="${mode}" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 px-4 py-8">
      <button type="button" data-auth-modal-close aria-label="Đóng" class="absolute inset-0 cursor-pointer"></button>
      <form data-auth-form="${mode}" class="relative w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
        <div class="flex items-start justify-between gap-4">
          <div>
            <h1 class="text-2xl font-bold text-zinc-950">${title}</h1>
            <p class="mt-2 text-sm text-zinc-500">${switchText}
              <button type="button" data-auth-modal-open="${switchMode}" class="cursor-pointer font-semibold text-red-600 hover:text-red-700">${switchAction}</button>
            </p>
          </div>
          <button type="button" data-auth-modal-close aria-label="Đóng" class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950">
            <i aria-hidden="true" class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div data-auth-error class="mt-5 hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>

        ${
          isRegister
            ? `
	          <label class="mt-5 block">
	            <span class="text-sm font-medium text-zinc-700">Họ tên</span>
	            <input name="displayName" placeholder="Nguyễn Văn A" class="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-red-500" required />
	          </label>
	        `
            : ""
        }

	        <label class="mt-5 block">
	          <span class="text-sm font-medium text-zinc-700">Email</span>
	          <input name="email" type="email" placeholder="you@example.com" class="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-red-500" required />
	        </label>
	
	        <label class="mt-4 block">
	          <span class="text-sm font-medium text-zinc-700">Mật khẩu</span>
	          <input name="password" type="password" minlength="8" placeholder="Tối thiểu 8 ký tự" class="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-red-500" required />
	        </label>

        <button type="submit" class="mt-6 w-full cursor-pointer rounded-md bg-red-600 px-4 py-2.5 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-400">
          ${title}
        </button>
      </form>
    </section>
  `;
}

export function renderAuthModals(): string {
  return `${renderAuthForm("login")}${renderAuthForm("register")}`;
}

function closeAuthModals(): void {
  document
    .querySelectorAll<HTMLElement>("[data-auth-modal]")
    .forEach((modal) => modal.classList.add("hidden"));
}

export function openAuthModal(mode: AuthMode = "login"): void {
  closeAuthModals();

  const modal = document.querySelector<HTMLElement>(
    `[data-auth-modal="${mode}"]`,
  );
  const errorBox = modal?.querySelector<HTMLElement>("[data-auth-error]");
  const firstInput = modal?.querySelector<HTMLInputElement>("input");

  errorBox?.classList.add("hidden");
  modal?.classList.remove("hidden");
  firstInput?.focus();
}

export function bindAuthModals(): void {
  if (authModalEventsBound) {
    return;
  }

  document.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const openButton = target.closest<HTMLElement>("[data-auth-modal-open]");

    if (openButton) {
      event.preventDefault();
      openAuthModal((openButton.dataset.authModalOpen as AuthMode) ?? "login");
      return;
    }

    if (target.closest("[data-auth-modal-close]")) {
      event.preventDefault();
      closeAuthModals();
    }
  });

  document.addEventListener("submit", async (event) => {
    const form = event.target;

    if (!(form instanceof HTMLFormElement) || !form.dataset.authForm) {
      return;
    }

    event.preventDefault();

    const mode = form.dataset.authForm as AuthMode;
    const errorBox = form.querySelector<HTMLElement>("[data-auth-error]");
    const submitButton = form.querySelector<HTMLButtonElement>(
      "button[type='submit']",
    );

    errorBox?.classList.add("hidden");

    if (submitButton) {
      submitButton.disabled = true;
    }

    try {
      if (mode === "register") {
        await authApi.register({
          displayName: getFormString(form, "displayName"),
          email: getFormString(form, "email"),
          password: getFormString(form, "password"),
        });
      } else {
        await authApi.login({
          email: getFormString(form, "email"),
          password: getFormString(form, "password"),
        });
      }

      closeAuthModals();
      window.dispatchEvent(new CustomEvent("app:auth-success"));
    } catch (error) {
      if (errorBox) {
        errorBox.textContent = errorMessage(error);
        errorBox.classList.remove("hidden");
      }
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
      }
    }
  });

  window.addEventListener("app:auth-modal", (event) => {
    const customEvent = event as CustomEvent<{ mode?: AuthMode }>;
    openAuthModal(customEvent.detail.mode ?? "login");
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeAuthModals();
    }
  });

  authModalEventsBound = true;
}
