import { defineConfig } from "vite";

export default defineConfig({
  base: "/CalendarioAdviento/",

  server: {
    port: 5173,
    open: true,
  },

  build: {
    target: "es2022",
    outDir: "dist",
    assetsInlineLimit: 4096,
  },
});
