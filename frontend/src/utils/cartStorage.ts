export const CART_STORAGE_KEY = "daily_brew_cart_v1";

export interface StoredCartEntry {
  productId: string;
  quantity: number;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export function loadCartEntries(storage?: StorageLike | null): StoredCartEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (row): row is StoredCartEntry =>
          typeof row === "object" &&
          row !== null &&
          typeof row.productId === "string" &&
          typeof row.quantity === "number" &&
          Number.isFinite(row.quantity) &&
          row.quantity >= 1,
      )
      .map((row) => ({ productId: row.productId, quantity: Math.floor(row.quantity) }));
  } catch {
    return [];
  }
}

export function saveCartEntries(storage: StorageLike | null | undefined, entries: StoredCartEntry[]): void {
  if (!storage) return;
  try {
    storage.setItem(CART_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore quota/storage errors in private browsing
  }
}

export function addCartEntry(
  entries: StoredCartEntry[],
  productId: string,
  quantity: number = 1,
): StoredCartEntry[] {
  const addQty = Math.max(1, Math.floor(quantity));
  const existing = entries.find((e) => e.productId === productId);
  if (existing) {
    return entries.map((e) =>
      e.productId === productId ? { ...e, quantity: e.quantity + addQty } : e,
    );
  }
  return [...entries, { productId, quantity: addQty }];
}

export function updateCartEntryQty(
  entries: StoredCartEntry[],
  productId: string,
  delta: number,
): StoredCartEntry[] {
  return entries
    .map((e) => (e.productId === productId ? { ...e, quantity: e.quantity + delta } : e))
    .filter((e) => e.quantity > 0);
}

export function removeCartEntry(entries: StoredCartEntry[], productId: string): StoredCartEntry[] {
  return entries.filter((e) => e.productId !== productId);
}
