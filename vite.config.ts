import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    tanstackStart({
      router: { quoteStyle: "double", semicolons: true },
      // Prerender mode: the build writes one HTML file per page into `dist/client`. It starts at the
      // routes without a parameter and follows every link, so it reaches each page of the two menus.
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
