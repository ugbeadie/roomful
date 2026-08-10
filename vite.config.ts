import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "apple-touch-icon.png"],
      manifest: {
        name: "Roomful — home contents inventory",
        short_name: "Roomful",
        description:
          "Catalogue what you own, room by room, so you have proof of contents for an insurance claim. Everything stays on your device.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#0c0d0f",
        theme_color: "#0c0d0f",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,woff2}"],
        // The font packages ship every subset. Only latin and latin-ext are
        // ever requested (₦ lives in latin-ext), so the rest stay out of the
        // precache manifest rather than being downloaded on install.
        globIgnores: [
          "**/*cyrillic*",
          "**/*greek*",
          "**/*vietnamese*",
          "**/*-italic-*",
        ],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
