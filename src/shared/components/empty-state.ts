import { escapeHtml } from "../utils/dom";

export function renderEmptyState(title: string, description: string): string {
  return `
    <div class="rounded-lg border border-dashed border-zinc-300 bg-white px-5 py-10 text-center">
      <h2 class="text-lg font-semibold text-zinc-950">${escapeHtml(title)}</h2>
      <p class="mt-2 text-sm text-zinc-500">${escapeHtml(description)}</p>
    </div>
  `;
}
