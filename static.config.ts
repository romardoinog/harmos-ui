import { defineConfig, type Plugin } from "vite";

import { existsSync } from "node:fs";
import { join } from "node:path";

const OUTPUT = "dist/client";
/**
 * The path of a page: plain names with one slash before each, as `/components/button`.
 * No other path gets a redirect, because a browser reads `//host` and `/\host` as another site.
 */
const PAGE_PATH = /^(\/[\w-]+)+$/;

/**
 * Sends `/components/button` to `/components/button/`, as a static host does for a folder with an
 * `index.html`. `vite preview` answers the address without the slash with a 404.
 */
const addSlash: Plugin = {
  name: "add-slash",
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      const [path = "", query = null] = (request.url ?? "").split("?");
      // The pattern comes first, so a path with `..` never reaches the file system.
      const isPage =
        PAGE_PATH.test(path) && existsSync(join(OUTPUT, path, "index.html"));
      if (!isPage) {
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
