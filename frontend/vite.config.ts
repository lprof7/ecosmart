import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["ecosmart-logo.png"],
      workbox: {
        navigateFallbackDenylist: [/^\/api\//]
      },
      manifest: {
        name: "EcoSmart Packaging",
        short_name: "EcoSmart",
        description: "Smart biodegradable packaging freshness & traceability platform",
        theme_color: "#013C23",
        background_color: "#F5F8F2",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/ecosmart-logo.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "/ecosmart-logo.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  },
  server: {
    port: 5173
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "react-router-dom"],
          firebase: ["firebase/app", "firebase/auth", "firebase/firestore"],
          charts: ["recharts"]
        }
      }
    }
  }
});
