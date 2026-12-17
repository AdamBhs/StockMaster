import test from "node:test";
import assert from "node:assert/strict";
import { seed, series, applyChange, status } from "./data.js";
test("Demo history has valid balances and distinct periods", () => {
  const d = seed();
  const rows = d.inventory.map((r) => ({
    ...r,
    product: d.products.find((p) => p.id === r.productId),
  }));
  const days = series(rows, d.movements, 28);
  for (const field of ["IN", "OUT"]) {
    const sum = (list) => list.reduce((s, x) => s + x[field], 0);
    assert.notEqual(sum(days.slice(0, 14)), sum(days.slice(14)));
  }
  for (const m of d.movements) {
    const row = rows.find(
      (x) => x.productId === m.productId && x.warehouseId === m.warehouseId,
    );
    row.quantity += m.type === "IN" ? -m.quantity : m.quantity;
    assert.ok(row.quantity >= 0);
  }
});
test("Stock-out limits, threshold notifications and replenishment", () => {
  const d = seed(),
    r = d.inventory[0];
  const move = (data, quantity, path = "out") =>
    applyChange(data, "inventory/stock-" + path, "POST", {
      productId: 1,
      warehouseId: 1,
      quantity,
    });
  assert.throws(() => move(d, r.quantity + 1));
  assert.throws(() => move(d, 0));
  const low = move(d, r.quantity - 25);
  assert.equal(low.notifications[0].currentQuantity, 25);
  assert.equal(
    status({ ...low.inventory[0], product: d.products[0] }),
    "Low stock",
  );
  const zero = move(low, 25);
  assert.equal(zero.inventory[0].quantity, 0);
  assert.equal(move(zero, 40, "in").inventory[0].quantity, 40);
});
test("Archived identifiers cannot reconnect old stock to new products", () => {
  const d = seed();
  const archived = applyChange(d, "products", "DELETE", null, 24);
  assert.throws(() => applyChange(archived, "products", "POST", d.products[0]));
  assert.equal(
    applyChange(archived, "products", "POST", { sku: "NEW" }).products[0].id,
    25,
  );
});
