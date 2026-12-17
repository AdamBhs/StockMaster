import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  return {
    server: {
      strictPort: true,
      proxy:
        env.VITE_MODE === "live"
          ? {
              "/api/": {
                target: env.VITE_GATEWAY || "http://localhost:8080",
                changeOrigin: false,
              },
            }
          : undefined,
    },
  };
});
