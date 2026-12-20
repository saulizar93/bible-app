import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  // Served at the root of onenessstudybible.com (GitHub Pages custom domain);
  // saulizar93.github.io/bible-app/ redirects there.
  base: "/",
  plugins: [react()],
});
