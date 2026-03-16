import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@shared": path.resolve(__dirname, "..", "shared"),
    },
  },
  define: {
    global: 'globalThis',
  },
  optimizeDeps: {
    include: ['leaflet', 'react-d3-tree', 'd3'],
  },
  ssr: {
    noExternal: ['react-d3-tree'],
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5557",
        changeOrigin: true,
      },
      "/ws": {
        target: "ws://localhost:5557",
        ws: true,
      },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});