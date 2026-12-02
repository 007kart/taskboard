import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// GitHub Pages serves the project at /taskboard/, so production builds (and
// `vite preview`, which serves them) use that base path. The dev server uses "/".
// Override with BASE_PATH when hosting somewhere else.
export default defineConfig(({ mode }) => ({
  base: mode === "development" ? "/" : (process.env.BASE_PATH ?? "/taskboard/"),
  plugins: [react(), tailwindcss()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
    include: ["src/**/*.test.{js,jsx}"],
    css: false,
  },
}));
