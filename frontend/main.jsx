import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Boxes,
  Package,
  Warehouse,
  ArrowLeftRight,
  Bell,
  Settings,
  Search,
  Plus,
  ChevronRight,
  PanelLeft,
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  Database,
  X,
  Pencil,
  Archive,
  Headphones,
  Keyboard,
  Usb,
  Mouse,
  Monitor,
  Speaker,
  Box,
  RefreshCw,
  LogOut,
  Layers,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { empty, status, key } from "./data";
import { live, login, load, save, logout } from "./api";
import { fmt, Select } from "./controls";
const Dashboard = React.lazy(() => import("./Dashboard"));
const nav = {
  Dashboard: LayoutDashboard,
  Inventory: Boxes,
  Products: Package,
  Warehouses: Warehouse,
  Movements: ArrowLeftRight,
  Notifications: Bell,
  Settings,
};
const stamp = (x) =>
  new Date(x).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
function Product({ p }) {
  const Icon = live
    ? Box
    : [Headphones, Keyboard, Usb, Mouse, Monitor, Speaker][p.id - 1] || Package;
  return (
    <div className="row product">
      <span className="thumb">
        <Icon size={20} />
      </span>
      <div>
        {p.name}
        <small>{p.sku}</small>
      </div>
    </div>
  );
}
function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="between">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function App() {
  const [user, setUser] = useState(null),
    [data, setData] = useState(empty),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const [page, setPage] = useState("Dashboard"),
    [wh, setWh] = useState(""),
    [filter, setFilter] = useState(""),
    [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false),
    [days, setDays] = useState(14),
    [modal, setModal] = useState(null),
    [formError, setFormError] = useState("");
  const [pid, setPid] = useState(""),
    [wid, setWid] = useState(""),
    [type, setType] = useState("IN");
  const search = useRef();
  async function refresh(u = user) {
    setBusy(true);
    setError("");
    try {
      setData(await load(u.role));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    login()
      .then((u) => {
        setUser(u);
        refresh(u);
      })
      .catch((e) => setError(e.message || "Sign-in failed"));
    function shortcut(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search.current?.focus();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(""), 3000);
      return () => clearTimeout(t);
    }
  }, [notice]);
  if (!user)
    return (
      <main>
        {error || "Opening StockMaster…"}
        {error && <button onClick={() => location.reload()}>Retry</button>}
      </main>
    );
  const admin = user.role === "ADMIN",
    manage = user.role !== "EMPLOYEE";
  const { products, warehouses } = data;
  const prod = new Map(products.map((p) => [p.id, p])),
    ware = new Map(warehouses.map((w) => [w.id, w]));
  const matches = (...values) =>
    values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const scoped = (x) => !wh || x.warehouseId === +wh;
  const enrich = (x) => ({
    ...x,
    product: prod.get(x.productId) || { name: "Product #" + x.productId },
    warehouse: ware.get(x.warehouseId) || {
      name: "Warehouse #" + x.warehouseId,
    },
  });
  const rows = data.inventory
    .filter(
      (x) => scoped(x) && prod.has(x.productId) && ware.has(x.warehouseId),
    )
    .map(enrich);
  const recent = (list) =>
    list
      .filter(scoped)
      .map(enrich)
      .sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id,
      );
  const moves = recent(data.movements),
    alerts = recent(data.notifications);
  const dash = page === "Dashboard",
    catalog = page === "Products",
    locations = page === "Warehouses",
    stock = page === "Inventory",
    notifications = page === "Notifications",
    settings = page === "Settings";

  const visiblePage = dash && query ? "Inventory" : page;
  function go(name, f = "") {
    setPage(name);
    setFilter(f);
    setQuery("");
    setMenu(false);
  }
  function edit(kind, row = {}, remove = false) {
    setFormError("");
    setPid(String(row.productId || products[0]?.id || ""));
    setWid(String(row.warehouseId || wh || warehouses[0]?.id || ""));
    setType("IN");
    setModal({ kind, row, remove });
  }
  const { kind, row = {}, remove } = modal || {};
  const moving = kind === "movement",
    productForm = kind === "product";
  const verb = remove
    ? productForm
      ? "Archive"
      : "Deactivate"
    : row.id && !moving
      ? "Edit"
      : "Add";
  const available =
    data.inventory.find((x) => x.productId === +pid && x.warehouseId === +wid)
      ?.quantity || 0;
  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    for (const k in body) body[k] = body[k].trim();
    if (!moving && !remove && (!body.name || !(body.sku || body.code)))
      return setFormError("Enter a name and identifier.");
    if (moving)
      Object.assign(body, {
        warehouseId: +wid,
        productId: +pid,
        quantity: +body.quantity,
      });
    if (productForm && !remove) body.minimumStock = +body.minimumStock;
    setBusy(true);
    setFormError("");
    try {
      const next = await save(
        data,
        moving ? "inventory/stock-" + type.toLowerCase() : kind + "s",
        remove ? "DELETE" : row.id && !moving ? "PUT" : "POST",
        remove ? undefined : body,
        moving ? undefined : row.id,
      );
      setModal(null);
      setNotice(
        remove
          ? "Record removed"
          : moving
            ? "Movement recorded"
            : "Changes saved",
      );
      if (remove && !productForm && wh === String(row.id)) setWh("");
      if (next) setData(next);
      else await refresh();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const action = (x) => (
    <div className="row">
      {manage && (
        <button
          title="Edit"
          onClick={() => edit(catalog ? "product" : "warehouse", x)}
        >
          <Pencil size={16} />
        </button>
      )}
      {admin && (
        <button
          title={catalog ? "Archive" : "Deactivate"}
          onClick={() => edit(catalog ? "product" : "warehouse", x, true)}
        >
          <Archive size={16} />
        </button>
      )}
    </div>
  );
  function table() {
    const inv = visiblePage === "Inventory";
    let list = catalog
      ? products
      : locations
        ? warehouses
        : inv
          ? rows
          : notifications
            ? alerts
            : moves;
    list = list.filter(
      (x) =>
        matches(
          x.name,
          x.sku,
          x.category,
          x.address,
          x.code,
          x.product?.name,
          x.product?.sku,
          x.warehouse?.name,
          x.performedBy,
          x.description,
          x.message,
        ) &&
        (!filter || (inv ? status(x) : x.type) === filter),
    );
    if (dash && !query) list = list.slice(0, 6);
    const headers = catalog
      ? ["Product", "Category", "Minimum stock", "Total units", ""]
      : locations
        ? ["Warehouse", "Code", "Address", "Total units", ""]
        : inv
          ? ["Product", "Warehouse", "Quantity", "Minimum", "Status", ""]
          : notifications
            ? ["Product", "Warehouse", "Message", "Quantity", "Minimum", "Date"]
            : [
                "Product",
                "Type",
                "Quantity",
                "Warehouse",
                "Performed by",
                "Date & time",
                ...(dash ? [] : ["Description"]),
              ];
    return (
      <section className="table">
        <div className="between">
          <h2>
            {dash && !query
              ? "Recent movements"
              : dash
                ? "Inventory results"
                : page + " (" + list.length + ")"}
          </h2>
          {dash && !query ? (
            <button className="link" onClick={() => go("Movements")}>
              View all <ArrowRight size={15} />
            </button>
          ) : stock || page === "Movements" ? (
            <Select
              aria-label="Filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">All {stock ? "statuses" : "types"}</option>
              {(stock
                ? ["In stock", "Low stock", "Out of stock"]
                : ["IN", "OUT"]
              ).map((l) => (
                <option key={l}>{l}</option>
              ))}
            </Select>
          ) : null}
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((x) => {
                const incoming = x.type === "IN",
                  Arrow = incoming ? ArrowDownLeft : ArrowUpRight;
                const cells =
                  catalog || locations
                    ? [
                        catalog ? <Product p={x} /> : x.name,
                        catalog ? x.category : x.code,
                        catalog ? x.minimumStock : x.address,
                        fmt(
                          data.inventory
                            .filter(
                              (r) =>
                                prod.has(r.productId) &&
                                ware.has(r.warehouseId) &&
                                (catalog ? r.productId : r.warehouseId) ===
                                  x.id,
                            )
                            .reduce((s, r) => s + r.quantity, 0),
                        ),
                        action(x),
                      ]
                    : [
                        <Product p={x.product} />,
                        ...(inv
                          ? [
                              x.warehouse.name,
                              fmt(x.quantity),
                              x.product.minimumStock,
                              <span
                                className={
                                  "pill " +
                                  (!x.quantity
                                    ? "bad"
                                    : status(x) === "In stock"
                                      ? "good"
                                      : "warn")
                                }
                              >
                                {status(x)}
                              </span>,
                              <button
                                title="Record movement"
                                onClick={() => edit("movement", x)}
                              >
                                <ArrowLeftRight size={17} />
                              </button>,
                            ]
                          : notifications
                            ? [
                                x.warehouse.name,
                                x.message,
                                x.currentQuantity,
                                x.minimumStock,
                                stamp(x.createdAt),
                              ]
                            : [
                                <span
                                  className={
                                    "pill " + (incoming ? "good" : "out")
                                  }
                                >
                                  <Arrow size={14} />
                                  Stock {incoming ? "in" : "out"}
                                </span>,
                                <b
                                  className={incoming ? "positive" : "negative"}
                                >
                                  {incoming ? "+" : "−"}
                                  {fmt(x.quantity)}
                                </b>,
                                x.warehouse.name,
                                x.performedBy,
                                stamp(x.createdAt),
                                ...(dash ? [] : [x.description]),
                              ]),
                      ];
                return (
                  <tr key={x.id}>
                    {cells.map((c, i) => (
                      <td key={i}>{c ?? "—"}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!list.length && <p>{busy ? "Loading…" : "No matching records."}</p>}
        </div>
      </section>
    );
  }
  const navButton = (name) => {
    const Icon = nav[name];
    return (
      <button
        key={name}
        className={page === name ? "active" : ""}
        onClick={() => go(name)}
      >
        <Icon />
        {name}
        {name === "Notifications" && alerts.length > 0 && (
          <em>{alerts.length}</em>
        )}
      </button>
    );
  };
  return (
    <div className={"shell " + (menu ? "toggle" : "")}>
      <div className="shade" onClick={() => setMenu(false)} />
      <aside>
        <div className="brand">
          <Layers size={31} strokeWidth={2.6} />
          StockMaster
        </div>
        <nav>
          <label>Workspace</label>
          {Object.keys(nav).slice(0, 5).map(navButton)}
          <label>System</label>
          {manage && navButton("Notifications")}
          {navButton("Settings")}
        </nav>
        <footer>
          {!live && (
            <button className="demo" onClick={() => go("Settings")}>
              <Database size={16} />
              Demo mode
              <span />
            </button>
          )}
          <div className="row profile">
            <span>
              {user.name
                .split(" ")
                .slice(0, 2)
                .map((s) => s[0])
                .join("")
                .toUpperCase()}
            </span>
            <div>
              {user.name}
              <small>
                {admin ? "Administrator" : manage ? "Manager" : "Employee"}
              </small>
            </div>
            {live && (
              <button title="Sign out" onClick={logout}>
                <LogOut />
              </button>
            )}
          </div>
        </footer>
      </aside>
      <div className="workspace">
        <header>
          <button aria-label="Toggle navigation" onClick={() => setMenu(!menu)}>
            <PanelLeft />
          </button>
          <div className="crumb">
            Workspace <ChevronRight size={14} /> <b>{page}</b>
          </div>
          {!settings && (
            <div className="search">
              <Search size={17} />
              <input
                ref={search}
                aria-label="Search"
                placeholder={
                  dash || stock
                    ? "Search inventory…"
                    : "Search " + page.toLowerCase() + "…"
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query ? (
                <button aria-label="Clear search" onClick={() => setQuery("")}>
                  <X size={15} />
                </button>
              ) : (
                <kbd>Ctrl K</kbd>
              )}
            </div>
          )}
          {live && (
            <button title="Refresh" disabled={busy} onClick={() => refresh()}>
              <RefreshCw />
            </button>
          )}
          {manage && (
            <button
              className="bell"
              aria-label="Notifications"
              onClick={() => go("Notifications")}
            >
              <Bell />
              {alerts.length > 0 && <i />}
            </button>
          )}
        </header>
        <main>
          <div className="between heading">
            <h1>{dash ? "Inventory overview" : page}</h1>
            <div className="row">
              {!catalog && !locations && !settings && (
                <Select
                  icon={Warehouse}
                  aria-label="Warehouse"
                  value={wh}
                  onChange={(e) => setWh(e.target.value)}
                >
                  <option value="">All warehouses</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </Select>
              )}
              {!settings && (!(catalog || locations) || manage) && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    edit(
                      catalog
                        ? "product"
                        : locations
                          ? "warehouse"
                          : "movement",
                    )
                  }
                >
                  <Plus size={18} />
                  {catalog
                    ? "Add product"
                    : locations
                      ? "Add warehouse"
                      : "New movement"}
                </button>
              )}
            </div>
          </div>
          {error ? (
            <section role="alert">
              {error}
              <button onClick={() => refresh()}>Retry</button>
            </section>
          ) : settings ? (
            <section>
              <h2>{live ? "Live gateway" : "Demo mode"}</h2>
              <p>
                {live
                  ? "Connected through the StockMaster API gateway."
                  : "Sample data and changes are stored in this browser. Resetting will erase your local demo changes."}
              </p>
              {live ? (
                <button onClick={logout}>Sign out</button>
              ) : (
                <button
                  className="primary"
                  onClick={() => {
                    if (confirm("Reset all demo data in this browser?")) {
                      localStorage.removeItem(key);
                      setWh("");
                      refresh();
                      go("Dashboard");
                    }
                  }}
                >
                  Reset demo data
                </button>
              )}
            </section>
          ) : (
            <>
              {dash && !query && (
                <React.Suspense
                  fallback={<section>Loading dashboard…</section>}
                >
                  <Dashboard
                    {...{ rows, moves, days, setDays }}
                    open={(l) => go("Inventory", l)}
                  />
                </React.Suspense>
              )}
              {table()}
            </>
          )}
        </main>
      </div>
      {notice && <div role="status">{notice}</div>}
      {modal && (
        <Modal
          title={moving ? "New movement" : verb + " " + kind}
          close={() => !busy && setModal(null)}
        >
          <form onSubmit={submit}>
            {remove ? (
              <p>
                {verb} {row.name}? This will hide it from active inventory. Its
                movement history will remain.
              </p>
            ) : moving ? (
              <>
                <div className="switch">
                  {["IN", "OUT"].map((t) => (
                    <button
                      type="button"
                      key={t}
                      className={type === t ? "active" : ""}
                      onClick={() => setType(t)}
                    >
                      Stock {t.toLowerCase()}
                    </button>
                  ))}
                </div>
                <label>
                  Product
                  <select
                    required
                    value={pid}
                    onChange={(e) => setPid(e.target.value)}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.sku}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Warehouse
                  <select
                    required
                    value={wid}
                    onChange={(e) => setWid(e.target.value)}
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Quantity · {available} available
                  <input
                    name="quantity"
                    required
                    type="number"
                    min="1"
                    max={type === "OUT" ? available : 2147483647 - available}
                  />
                </label>
                {(!pid || !wid) && <p>Create a product and warehouse first.</p>}
              </>
            ) : (
              <>
                {[
                  "name",
                  ...(productForm
                    ? ["sku", "category", "minimumStock"]
                    : ["code", "address"]),
                ].map((k) => (
                  <label key={k}>
                    {k === "sku"
                      ? "SKU"
                      : k === "minimumStock"
                        ? "Minimum stock"
                        : k[0].toUpperCase() + k.slice(1)}
                    <input
                      name={k}
                      defaultValue={row[k]}
                      required={!["address", "category"].includes(k)}
                      type={k === "minimumStock" ? "number" : "text"}
                      maxLength="255"
                      min="0"
                      max="2147483647"
                    />
                  </label>
                ))}
              </>
            )}
            {!remove && (
              <label>
                Description
                <textarea
                  name="description"
                  maxLength="255"
                  defaultValue={row.description}
                />
              </label>
            )}
            {formError && <div role="alert">{formError}</div>}
            <div className="row">
              <button
                type="button"
                disabled={busy}
                onClick={() => setModal(null)}
              >
                Cancel
              </button>
              <button
                className="primary"
                disabled={busy || (moving && (!pid || !wid))}
              >
                {busy
                  ? "Saving…"
                  : remove
                    ? verb
                    : moving
                      ? "Record movement"
                      : "Save " + kind}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
