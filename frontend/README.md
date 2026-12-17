# StockMaster frontend

The React dashboard starts in demo mode. No Docker, Java services, external fonts or authentication server are needed. Use Node 24 and pnpm 11.

```powershell
cd C:\Users\ASUS\Desktop\adem\StockMaster\frontend
pnpm install
pnpm dev
```

Open http://localhost:5173. Demo records are saved to local storage on that origin. Settings → Reset demo data restores the example catalog and movement history. Demo changes never sync to the gateway.

## Workflows

- Create a product with a unique SKU and minimum stock, then create a warehouse with a unique code. Record stock in to establish a balance. Stock out cannot exceed the selected balance.
- Select a warehouse to scope the dashboard, inventory, movements and notifications. Product and warehouse totals cover all active locations. Click a stock health category to inspect matching inventory.
- Stock health counts product and warehouse pairs with an inventory record. Low stock alerts include zero balances and quantities at or below the product minimum. Notifications are historical events, so replenishment does not remove them.
- The period selector changes daily movement totals and comparisons. Stock levels are reconstructed from current active balances and movement history using current minimums. Archived records disappear from active lists. Historical movements can display IDs for these records.
- Use Ctrl+K or Command+K to search the current list. Dashboard search looks through inventory.

## Running with the Compose stack

The frontend service in the root Compose file builds in live mode. Nginx serves the app at http://localhost:5173 and forwards /api/ to gateway-service:8080. Stop the standalone Vite server before using that port. The host running the browser must resolve keycloak.stockmaster.local to the Docker host (127.0.0.1 for a local setup). The stack expects the external volumes declared in docker-compose.yml.

The realm import includes the stockmaster-web client and three realm roles. Assign one of those roles to a Keycloak user before signing in. No user credentials are bundled with the frontend. With an existing realm, add any missing roles and configure the client as below in the Keycloak admin console. Startup import skips existing realms. Preserve the existing volumes.

## Connecting standalone Vite to the gateway

Copy `.env.example` to `.env.local`, set `VITE_MODE=live` and restart Vite. The app then requires Keycloak and the gateway. It never falls back to demo writes after an API error.

1. Configure a public OpenID Connect client named `stockmaster-web` in the `stockmaster` realm, or supply its existing ID via `VITE_CLIENT_ID`. Enable standard authorization code flow with PKCE S256, disable client authentication, and allow redirect and logout URLs `http://localhost:5173/*` and web origin `http://localhost:5173`. Use the actual frontend origin if different. Never put secrets in VITE variables.
2. Match the issuer in the gateway configuration. Local defaults use `http://localhost:8180`. The Docker profile uses `http://keycloak.stockmaster.local:8180` for `VITE_KEYCLOAK_URL`, which must also resolve from the browser.
3. Include realm roles in `realm_access.roles`. EMPLOYEE can view inventory and record movements. MANAGER adds catalog and warehouse editing and notifications. ADMIN can also archive products and deactivate warehouses. The gateway enforces permissions.
4. Vite proxies `/api/` to `VITE_GATEWAY` in live development. For production, build with the live environment and serve `dist/` with an HTTPS reverse proxy forwarding `/api/` to the gateway, preserving Authorization. Update Keycloak origins accordingly.

Run `pnpm test` for demo logic and mocked gateway tests and `pnpm build` for a production build. Live integration requires a separately configured backend.
