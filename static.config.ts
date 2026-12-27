import { defineConfig, type Plugin } from "vite";

import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const OUTPUT = "dist/client";
/**
 * The path of a page: plain names with one slash before each, as `/components/button`.
 * No other path gets a redirect, because a browser reads `//host` and `/\host` as another site.
 */
const PAGE_PATH = /^(\/[\w-]+)+$/;
/** The path of the HTML file of a page, as `/components/button/index.html`. */
const HTML_PATH = /^(\/[\w-]+)+\.html$/;

/**
 * Makes `vite preview` answer as a static host does.
 * It sends `/components/button` to `/components/button/`, the address of a folder with an
 * `index.html`. It answers an address without a file with `404.html` and the status 404.
 */
const staticHost: Plugin = {
  name: "static-host",
  configurePreviewServer(server) {
    const { root, build } = server.config;
    const output = resolve(root, build.outDir);

    server.middlewares.use((request, response, next) => {
      const [path = "", query = null] = (request.url ?? "").split("?");
      // The pattern comes first, so a path with `..` never reaches the file system.
      const isPage =
        PAGE_PATH.test(path) && existsSync(join(output, path, "index.html"));
      if (!isPage) {
        next();
        return;
      }
      const end = query == null ? "" : `?${query}`;
      response.writeHead(301, { Location: `${path}/${end}` });
      response.end();
    });

    // Vite runs the returned function after it has served each file that is no HTML file. By
    // then it has also turned the address of a folder with a page into the path of its `index.html`.
    return () => {
      server.middlewares.use((request, response, next) => {
        const [path = ""] = (request.url ?? "").split("?");
        const notFoundFile = join(output, "404.html");
        const isHtmlFile =
          HTML_PATH.test(path) && existsSync(join(output, path));
        // Without a build that has the file, Vite answers with its own empty 404.
        if (isHtmlFile || !existsSync(notFoundFile)) {
          next();
          return;
        }
        response.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        response.end(readFileSync(notFoundFile));
      });
    };
  },
};

// Stands for a static host: `vite preview` without the Start plugin serves the files of the build.
// With `mpa`, an address without an HTML file gets a 404 and not the home page.
export default defineConfig({
  appType: "mpa",
  build: { outDir: OUTPUT },
  plugins: [staticHost],
});
