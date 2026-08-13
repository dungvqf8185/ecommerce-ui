export type ToastKind = "success" | "error" | "info";

const toneClass: Record<ToastKind, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-red-200 bg-red-50 text-red-800",
  info: "border-zinc-200 bg-white text-zinc-800"
};

function getToastContainer(): HTMLDivElement {
  const existingContainer =
    document.querySelector<HTMLDivElement>("[data-toast-container]");

  if (existingContainer) {
    return existingContainer;
  }

  const container = document.createElement("div");
  container.dataset.toastContainer = "true";
  container.className =
    "pointer-events-none fixed right-4 top-[85px] z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2";
  document.body.append(container);

  return container;
}

export function showToast(message: string, kind: ToastKind = "info"): void {
  const container = getToastContainer();
  const toast = document.createElement("div");
  toast.className = `pointer-events-auto rounded-md border px-4 py-3 text-sm shadow-lg ${toneClass[kind]}`;
  toast.textContent = message;
  container.append(toast);

  window.setTimeout(() => {
    toast.remove();

    if (container.children.length === 0) {
      container.remove();
    }
  }, 3200);
}
