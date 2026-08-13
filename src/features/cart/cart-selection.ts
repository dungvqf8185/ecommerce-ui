const cartSelectionKey = "cellphone-shop-cart-selection";

export function getSelectedCartProductIds(): string[] {
  const rawSelection = sessionStorage.getItem(cartSelectionKey);

  if (!rawSelection) {
    return [];
  }

  try {
    const parsedSelection: unknown = JSON.parse(rawSelection);
    return Array.isArray(parsedSelection)
      ? parsedSelection.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

export function hasSelectedCartProductIds(): boolean {
  return sessionStorage.getItem(cartSelectionKey) !== null;
}

export function setSelectedCartProductIds(productIds: string[]): void {
  sessionStorage.setItem(cartSelectionKey, JSON.stringify([...new Set(productIds)]));
}

export function addSelectedCartProductId(productId: string): void {
  if (!productId || !hasSelectedCartProductIds()) {
    return;
  }

  setSelectedCartProductIds([...getSelectedCartProductIds(), productId]);
}

export function clearSelectedCartProductIds(): void {
  sessionStorage.removeItem(cartSelectionKey);
}
