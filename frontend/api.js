import { gateway } from "./gateway.js";
import { key, seed, applyChange } from "./data";
export const live = import.meta.env.VITE_MODE === "live";
let auth;
export async function login() {
  if (!live) return { name: "Alex Morgan", role: "ADMIN" };
  const { default: Keycloak } = await import("keycloak-js");
  auth = new Keycloak({
    url: import.meta.env.VITE_KEYCLOAK_URL || "http://localhost:8180",
    realm: "stockmaster",
    clientId: import.meta.env.VITE_CLIENT_ID || "stockmaster-web",
  });
  await auth.init({
    onLoad: "login-required",
    pkceMethod: "S256",
    checkLoginIframe: false,
  });
  const role = ["ADMIN", "MANAGER", "EMPLOYEE"].find((r) =>
    auth.hasRealmRole(r),
  );
  if (!role) throw Error("This account has no StockMaster role.");
  return { name: auth.tokenParsed.preferred_username, role };
}
export const logout = () =>
  auth?.logout({ redirectUri: location.origin + "/" });
export async function load(role) {
  if (!live) {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
    const initial = seed();
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  return gateway(auth).load(role);
}
export async function save(data, path, method, body, id) {
  if (live) return gateway(auth).save(path, method, body, id);
  const next = applyChange(data, path, method, body, id);
  localStorage.setItem(key, JSON.stringify(next));
  return next;
}
