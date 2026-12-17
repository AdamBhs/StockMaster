import { test } from "node:test";
import assert from "node:assert/strict";
import { gateway } from "./gateway.js";

function setup(status = 200) {
  const calls = [];
  const auth = {
    token: "old",
    async updateToken(seconds) {
      assert.equal(seconds, 30);
      this.token = "renewed";
    },
  };
  const client = gateway(auth, async (url, options) => {
    calls.push({ url, ...options });
    return new Response(status === 204 ? null : "[]", { status });
  });
  return { client, calls };
}
test("Manager reads all five gateway collections with a refreshed token", async () => {
  const { client, calls } = setup();
  await client.load("MANAGER");
  assert.deepEqual(calls.map((c) => c.url).sort(), [
    "/api/inventory",
    "/api/inventory/movements",
    "/api/notifications",
    "/api/products",
    "/api/warehouses",
  ]);
  assert.ok(
    calls.every(
      (c) => c.method === "GET" && c.headers.Authorization === "Bearer renewed",
    ),
  );
});
test("Employees skip restricted notifications", async () => {
  const { client, calls } = setup();
  assert.deepEqual((await client.load("EMPLOYEE")).notifications, []);
  assert.equal(calls.length, 4);
  assert.ok(!calls.some((c) => c.url === "/api/notifications"));
});
test("Stock requests use the inventory DTO and archive accepts an empty response", async () => {
  const { client, calls } = setup(204);
  const body = {
    warehouseId: 1,
    productId: 2,
    quantity: 5,
    description: "Delivery",
  };
  await client.save("inventory/stock-in", "POST", body);
  await client.save("inventory/stock-out", "POST", body);
  await client.save("products", "DELETE", undefined, 2);
  await client.save("warehouses", "PUT", { name: "West", code: "W" }, 3);
  assert.deepEqual(
    calls.map((c) => [c.method, c.url]),
    [
      ["POST", "/api/inventory/stock-in"],
      ["POST", "/api/inventory/stock-out"],
      ["DELETE", "/api/products/2"],
      ["PUT", "/api/warehouses/3"],
    ],
  );
  assert.deepEqual(JSON.parse(calls[0].body), body);
  assert.equal(calls[2].body, undefined);
});
test("A stock conflict is surfaced without a retry", async () => {
  const { client, calls } = setup(409);
  await assert.rejects(
    client.save("inventory/stock-out", "POST", {}),
    /insufficient stock/,
  );
  assert.equal(calls.length, 1);
});
