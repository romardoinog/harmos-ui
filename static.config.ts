import { defineConfig, type Plugin } from "vite";

import { existsSync } from "node:fs";
import { join } from "node:path";

const OUTPUT = "dist/client";

/**
 * Sends `/components/button` to `/components/button/`, as a static host does for a folder with an
 * `index.html`. `vite preview` answers the address without the slash with a 404.
 */
const addSlash: Plugin = {
  name: "add-slash",
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      const [path = "", query = null] = (request.url ?? "").split("?");
      const isPage = existsSync(join(OUTPUT, path, "index.html"));
      if (path.endsWith("/") || !isPage) {
        next();
        return;
      }
      const end = query == null ? "" : `?${query}`;
      response.writeHead(301, { Location: `${path}/${end}` });
      response.end();
    });
  },
};

// Stands for a static host: `vite preview` without the Start plugin serves the files of the build.
// With `mpa`, an address without an HTML file gets a 404 and not the home page.
export default defineConfig({
  appType: "mpa",
  build: { outDir: OUTPUT },
  plugins: [addSlash],
});
