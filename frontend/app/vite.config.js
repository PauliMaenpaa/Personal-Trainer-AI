import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import process from "node:process";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (command === "build" && !env.VITE_API_URL?.trim()) {
    throw new Error("VITE_API_URL must be set for production builds.");
  }

  return {
    plugins: [react(), tailwindcss()],
  };
});
