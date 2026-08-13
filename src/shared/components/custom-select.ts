import { escapeHtml } from "../utils/dom";

export type CustomSelectOption = {
  value: string;
  label: string;
};

type CustomSelectConfig = {
  id: string;
  name: string;
  value: string;
  options: CustomSelectOption[];
  placeholder: string;
  className?: string;
  buttonClassName?: string;
};

const defaultButtonClass =
  "flex h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-zinc-300 bg-white px-3 text-left text-sm outline-none focus:border-red-500";

function renderCustomSelectOption(option: CustomSelectOption, value: string): string {
  const isSelected = option.value === value;

  return `
    <button type="button" role="option" data-custom-select-option data-value="${escapeHtml(option.value)}" aria-selected="${isSelected}" class="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-sm ${isSelected ? "bg-red-50 font-semibold text-red-600" : "text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950"}">
      <span class="truncate">${escapeHtml(option.label)}</span>
      ${isSelected ? `<i aria-hidden="true" class="fa-solid fa-check text-xs"></i>` : ""}
    </button>
  `;
}

export function renderCustomSelect(config: CustomSelectConfig): string {
  const selectedOption = config.options.find((option) => option.value === config.value);
  const label = selectedOption?.label ?? config.placeholder;

  return `
    <div id="${escapeHtml(config.id)}" data-custom-select class="relative ${config.className ?? ""}" data-placeholder="${escapeHtml(config.placeholder)}">
      <input data-custom-select-input type="hidden" name="${escapeHtml(config.name)}" value="${escapeHtml(config.value)}" />
      <button type="button" data-custom-select-button aria-haspopup="listbox" aria-expanded="false" class="${config.buttonClassName ?? defaultButtonClass}">
        <span data-custom-select-label class="truncate">${escapeHtml(label)}</span>
        <i aria-hidden="true" class="fa-solid fa-chevron-down text-xs text-zinc-400"></i>
      </button>
      <div data-custom-select-menu role="listbox" class="hidden absolute left-0 top-full z-50 mt-2 max-h-72 w-full overflow-y-auto rounded-md border border-zinc-200 bg-white py-1 shadow-lg">
        <div data-custom-select-options>
          ${config.options.map((option) => renderCustomSelectOption(option, config.value)).join("")}
        </div>
      </div>
    </div>
  `;
}

function setCustomSelectOpen(root: HTMLElement, isOpen: boolean): void {
  const button = root.querySelector<HTMLButtonElement>("[data-custom-select-button]");
  const menu = root.querySelector<HTMLElement>("[data-custom-select-menu]");

  button?.setAttribute("aria-expanded", String(isOpen));
  menu?.classList.toggle("hidden", !isOpen);
}

export function setCustomSelectOptions(
  root: HTMLElement,
  options: CustomSelectOption[],
  selectedValue: string,
): void {
  const input = root.querySelector<HTMLInputElement>("[data-custom-select-input]");
  const label = root.querySelector<HTMLElement>("[data-custom-select-label]");
  const optionsBox = root.querySelector<HTMLElement>("[data-custom-select-options]");
  const placeholder = root.dataset.placeholder ?? "";
  const selectedOption = options.find((option) => option.value === selectedValue);

  if (input) {
    input.value = selectedOption?.value ?? "";
  }

  if (label) {
    label.textContent = selectedOption?.label ?? placeholder;
  }

  if (optionsBox) {
    optionsBox.innerHTML = options
      .map((option) => renderCustomSelectOption(option, input?.value ?? ""))
      .join("");
  }
}

export function bindCustomSelect(root: HTMLElement): void {
  if (root.dataset.customSelectBound === "true") {
    return;
  }

  root.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const option = target.closest<HTMLElement>("[data-custom-select-option]");
    const button = target.closest<HTMLElement>("[data-custom-select-button]");

    if (option) {
      const input = root.querySelector<HTMLInputElement>("[data-custom-select-input]");
      const label = root.querySelector<HTMLElement>("[data-custom-select-label]");
      const value = option.dataset.value ?? "";

      if (input) {
        input.value = value;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }

      if (label) {
        label.textContent = option.textContent?.trim() ?? "";
      }

      setCustomSelectOpen(root, false);
      return;
    }

    if (button) {
      const isOpen =
        button.getAttribute("aria-expanded") === "true";
      setCustomSelectOpen(root, !isOpen);
    }
  });

  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setCustomSelectOpen(root, false);
    }
  });

  root.addEventListener("focusout", () => {
    window.setTimeout(() => {
      if (!root.contains(document.activeElement)) {
        setCustomSelectOpen(root, false);
      }
    }, 0);
  });

  root.dataset.customSelectBound = "true";
}
