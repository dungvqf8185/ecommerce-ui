import { profileApi } from "../../api/profile.api";
import { sessionStore } from "../../app/store";
import { showToast } from "../../shared/components/toast";
import type { User } from "../../shared/types/api.types";
import { escapeHtml, getFormString } from "../../shared/utils/dom";

function getRoleLabel(role: User["role"]): string {
  return role === "ADMIN" ? "Quản trị viên" : "Khách hàng";
}

function renderProfileForm(user: User): string {
  return `
    <section class="mx-auto max-w-3xl px-4 py-8">
      <div class="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <div class="flex flex-col gap-2 border-b border-zinc-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 class="text-2xl font-bold text-zinc-950">Thông tin cá nhân</h1>
            <p class="mt-1 text-sm text-zinc-500">${escapeHtml(user.email)}</p>
          </div>
	          <span class="w-fit rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700">${getRoleLabel(user.role)}</span>
        </div>

	        <form id="profile-form" class="mt-6">
	          <label class="block">
            <span class="text-sm font-medium text-zinc-700">Họ tên</span>
            <input name="displayName" value="${escapeHtml(user.displayName)}" class="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-red-500" required />
          </label>
          <button class="mt-5 cursor-pointer rounded-md bg-red-600 px-4 py-2.5 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-400">
            Lưu thay đổi
          </button>
        </form>
      </div>
    </section>
  `;
}

export async function renderProfilePage(): Promise<string> {
  try {
    const user = await profileApi.getMe();
    const session = sessionStore.getSession();

    if (session) {
      sessionStore.setSession({ ...session, user });
    }

    return renderProfileForm(user);
  } catch {
    return `
      <section class="mx-auto max-w-3xl px-4 py-8">
        <div class="rounded-lg border border-red-200 bg-red-50 p-5 text-red-700">
          Không thể tải thông tin cá nhân. Vui lòng đăng nhập lại.
        </div>
      </section>
    `;
  }
}

export function bindProfilePage(): void {
  const form = document.querySelector<HTMLFormElement>("#profile-form");

  if (!form) {
    return;
  }

  const submitButton = form.querySelector<HTMLButtonElement>("button")!;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submitButton.disabled = true;

    try {
      const user = await profileApi.updateMe({
        displayName: getFormString(form, "displayName")
      });
      const session = sessionStore.getSession();

      if (session) {
        sessionStore.setSession({ ...session, user });
      }

      showToast("Đã cập nhật thông tin cá nhân", "success");
    } catch {
      showToast("Không thể cập nhật thông tin", "error");
    } finally {
      submitButton.disabled = false;
    }
  });
}
