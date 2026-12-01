import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiBaseUrl =
    env.VITE_API_BASE_URL ||
    env.REACT_APP_API_BASE_URL ||
    env.API_BASE_URL ||
    "http://127.0.0.1:8000";

  return {
    plugins: [react()],
    define: {
      __WMS_API_BASE_URL__: JSON.stringify(apiBaseUrl.replace(/\/+$/, "")),
    },
  };
});

