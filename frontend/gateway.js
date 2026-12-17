import { empty } from "./data.js";
export function gateway(auth, send = fetch) {
  async function request(path, method = "GET", body) {
    await auth.updateToken(30);
    const response = await send("/api/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + auth.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const info = await response.json().catch(() => ({}));
      throw Error(
        info.detail ||
          info.message ||
          (response.status === 409
            ? "Conflicting record or insufficient stock."
            : path + " request failed (" + response.status + ")"),
      );
    }
    if (method === "GET") return response.json();
  }
  async function load(role) {
    const data = { ...empty };
    await Promise.all(
      Object.keys(data).map(async (k) => {
        if (k === "notifications" && role === "EMPLOYEE") return;
        data[k] = await request(k === "movements" ? "inventory/movements" : k);
        if (!Array.isArray(data[k]))
          throw Error("Unexpected response for " + k);
      }),
    );
    return data;
  }
  function save(path, method, body, id) {
    return request(path + (id ? "/" + id : ""), method, body);
  }
  return { load, save };
}
