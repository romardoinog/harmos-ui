import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // The year of the copyright line. A constant of the build keeps the prerendered page and the browser equal.
  define: { __BUILD_YEAR__: new Date().getFullYear() },
  plugins: [
    tanstackStart({
      router: {
        quoteStyle: "double",
        semicolons: true,
        // A test next to a route file is no route.
        routeFileIgnorePattern: "\\.test\\.",
      },
      // Prerender mode: the build writes one HTML file per page into `dist/client`. It starts at the
      // routes without a parameter and follows every link, so it reaches each page of the menu.
      prerender: {
        enabled: true,
        crawlLinks: true,
        // A link to a Markdown file in `public` leads to no page.
        filter: ({ path }) => !path.endsWith(".md"),
      },
    }),
    react(),
    tailwindcss(),
  ],
});
