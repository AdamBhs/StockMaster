export const empty = {
  products: [],
  warehouses: [],
  inventory: [],
  movements: [],
  notifications: [],
};
export const key = "stockmaster.demo.v1";
export function seed() {
  const products =
    "Wireless Headphones|Mechanical Keyboard|USB-C Hub|Wireless Mouse|27″ Monitor|Bluetooth Speaker|Laptop Stand|HD Webcam|Portable SSD|Charging Dock|Desk Lamp|Travel Adapter|Gaming Headset|Keyboard Pro|Power Bank|Ergonomic Mouse|4K Display|Studio Speakers|Monitor Arm|Conference Camera|External Drive|USB-C Charger|Desk Mat|HDMI Cable"
      .split("|")
      .map((name, i) => ({
        id: i + 1,
        name,
        sku:
          [
            "AUD",
            "KEY",
            "HUB",
            "MSE",
            "MON",
            "SPK",
            "STD",
            "CAM",
            "SSD",
            "PWR",
            "DSK",
            "CBL",
          ][i % 12] +
          "-" +
          (1001 + i),
        category: [
          "Audio",
          "Peripherals",
          "Accessories",
          "Peripherals",
          "Displays",
          "Audio",
          "Office",
          "Video",
          "Storage",
          "Power",
          "Office",
          "Accessories",
        ][i % 12],
        minimumStock: 25,
      }));
  const warehouses = ["Central Warehouse", "North Hub", "West Depot"].map(
    (name, i) => ({
      name,
      id: i + 1,
      code: ["CEN", "NTH", "WST"][i],
      address: ["Chicago, IL", "Milwaukee, WI", "Madison, WI"][i],
    }),
  );
  const inventory = warehouses.flatMap((w) =>
    products.map((p) => {
      const id = (w.id - 1) * 24 + p.id;
      return {
        id,
        productId: p.id,
        warehouseId: w.id,
        quantity: 100 + ((id * 137) % 205),
      };
    }),
  );
  const now = Date.now();
  const notifications = [];
  for (const r of inventory) {
    if (r.id % 5 === 0) {
      r.quantity = r.id % 15 === 0 ? 0 : (r.id % 19) + 2;
      notifications.push({
        ...r,
        currentQuantity: r.quantity,
        minimumStock: 25,
        message: r.quantity ? "Low stock" : "Out of stock",
        createdAt: new Date(now - r.id * 3520000).toISOString(),
      });
    }
  }
  // Rewind balances while seeding so no movement implies negative inventory.
  const balances = inventory.map((r) => r.quantity);
  const movements = [];

  const incoming = [
    185, 275, 165, 245, 210, 370, 295, 380, 215, 305, 248, 425, 305, 395,
  ];
  const outgoing = [
    90, 152, 80, 133, 105, 228, 140, 215, 105, 190, 125, 255, 170, 205,
  ];
  for (let i = 0; i < 60; i++) {
    const day = new Date(now);
    day.setDate(day.getDate() - i);
    const index = (69 - i) % 14;
    for (let j = 0; j < 6; j++) {
      const type = j % 2 ? "OUT" : "IN";
      const total = Math.round(
        (j % 2 ? outgoing : incoming)[index] *
          (i < 14 ? 1 : j % 2 ? 1.08 : 0.87),
      );
      const quantity = Math.floor(total / 3) + (j < 2 ? total % 3 : 0);
      let slot = ((j + i) % 3) * 24 + ((i * 5 + j) % 24);
      if (type === "IN" && balances[slot] < quantity)
        slot = balances.indexOf(Math.max(...balances));
      const { productId, warehouseId } = inventory[slot];
      balances[slot] += type === "IN" ? -quantity : quantity;
      const createdAt = new Date(
        Math.max(
          new Date(day).setHours(0, 0, 0, 0),
          day.getTime() - (5 + j * 9) * 60000,
        ),
      ).toISOString();
      movements.push({
        id: 360 - i * 6 - j,
        productId,
        warehouseId,
        quantity,
        type,
        createdAt,
        performedBy: ["Alex Morgan", "Jamie Chen", "Sam Wilson"][j % 3],
        description: j % 2 ? "Customer order" : "Supplier delivery",
      });
    }
  }
  return { products, warehouses, inventory, movements, notifications };
}
export function applyChange(data, path, method, body, id) {
  const next = structuredClone(data);
  const createdAt = new Date().toISOString();
  const nextId = (list) => list.reduce((max, x) => Math.max(max, x.id), 0) + 1;
  if (path.startsWith("inventory/")) {
    const { productId, warehouseId, quantity } = body;
    const type = path.endsWith("in") ? "IN" : "OUT";
    let row = next.inventory.find(
      (x) => x.productId === productId && x.warehouseId === warehouseId,
    );
    if (!row) {
      row = { id: nextId(next.inventory), productId, warehouseId, quantity: 0 };
      next.inventory.push(row);
    }
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      (type === "OUT" && row.quantity < quantity)
    )
      throw Error("Invalid quantity or insufficient stock.");
    row.quantity += type === "IN" ? quantity : -quantity;
    row.updatedAt = createdAt;
    next.movements.unshift({
      ...body,
      id: nextId(next.movements),
      type,
      performedBy: "Alex Morgan",
      createdAt,
    });
    const { minimumStock } = next.products.find((p) => p.id === productId);
    if (row.quantity <= minimumStock)
      next.notifications.unshift({
        id: nextId(next.notifications),
        productId,
        warehouseId,
        currentQuantity: row.quantity,
        minimumStock,
        createdAt,
        message: row.quantity ? "Low stock" : "Out of stock",
      });
  } else if (method === "DELETE") {
    next[path] = next[path].filter((x) => x.id !== id);
  } else {
    const field = path === "products" ? "sku" : "code";
    if (
      next[path].some(
        (x) =>
          x.id !== id && x[field].toLowerCase() === body[field].toLowerCase(),
      )
    )
      throw Error("This " + field + " is already in use.");
    if (id)
      Object.assign(
        next[path].find((x) => x.id === id),
        body,
      );
    else {
      const fieldId = path === "products" ? "productId" : "warehouseId";
      const fresh = next.inventory.reduce(
        (n, r) => Math.max(n, r[fieldId] + 1),
        nextId(next[path]),
      );
      next[path].unshift({ ...body, id: fresh, createdAt });
    }
  }
  return next;
}
export const status = (r) =>
  !r.quantity
    ? "Out of stock"
    : r.quantity <= r.product.minimumStock
      ? "Low stock"
      : "In stock";
export function series(rows, moves, n) {
  const days = Array.from({ length: n }, (_, i) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);
    return {
      date,
      label: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      IN: 0,
      OUT: 0,
    };
  });
  const byDate = new Map(days.map((d) => [+d.date, d]));
  const balances = new Map(
    rows.map((r) => [r.productId + "-" + r.warehouseId, { ...r }]),
  );
  for (const m of moves) {
    const day = byDate.get(new Date(m.createdAt).setHours(0, 0, 0, 0));
    if (day) {
      day[m.type] += m.quantity;
      (day.events ??= []).push(m);
    }
  }
  for (const day of days) {
    day.units = 0;
    day.low = 0;
    for (const r of balances.values()) {
      day.units += r.quantity;
      if (status(r) !== "In stock") day.low++;
    }
    for (const m of day.events || []) {
      const row = balances.get(m.productId + "-" + m.warehouseId);
      if (row) row.quantity += m.type === "IN" ? -m.quantity : m.quantity;
    }
  }
  return days.reverse();
}
