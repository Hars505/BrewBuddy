import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addCartEntry,
  updateCartEntryQty,
  removeCartEntry,
  loadCartEntries,
  saveCartEntries,
  type StoredCartEntry,
} from "./cartStorage.ts";

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe("cartStorage utilities", () => {
  it("adds, increments, decrements, and removes entries cleanly", () => {
    let items: StoredCartEntry[] = [];
    items = addCartEntry(items, "hazelnut-cold-brew", 1);
    assert.deepEqual(items, [{ productId: "hazelnut-cold-brew", quantity: 1 }]);

    items = addCartEntry(items, "hazelnut-cold-brew", 2);
    assert.deepEqual(items, [{ productId: "hazelnut-cold-brew", quantity: 3 }]);

    items = updateCartEntryQty(items, "hazelnut-cold-brew", -2);
    assert.deepEqual(items, [{ productId: "hazelnut-cold-brew", quantity: 1 }]);

    items = updateCartEntryQty(items, "hazelnut-cold-brew", -1);
    assert.deepEqual(items, []);

    items = addCartEntry(items, "classic-cold-brew", 2);
    items = removeCartEntry(items, "classic-cold-brew");
    assert.deepEqual(items, []);
  });

  it("persists and restores valid cart entries safely", () => {
    const store = makeMemoryStorage();
    saveCartEntries(store, [{ productId: "classic-cold-brew", quantity: 2 }]);
    assert.deepEqual(loadCartEntries(store), [{ productId: "classic-cold-brew", quantity: 2 }]);

    store.setItem("daily_brew_cart_v1", "{bad-json");
    assert.deepEqual(loadCartEntries(store), []);
  });
});
