import { createServer } from "vite";

import { join } from "node:path";

/** The root folder of the site. */
export const ROOT = join(import.meta.dirname, "..");

/**
 * Loads a file of the site through Vite and hands it to `run`, because the content uses `import.meta.glob`.
 * The server closes after `run`, so `run` must wait for each file that it still loads.
 */
export async function runWithVite<Module, Result>(
  file: string,
  run: (module: Module) => Result | Promise<Result>,
): Promise<Result> {
  const server = await createServer({
    root: ROOT,
    // The content needs no plugin, and the one of TanStack Start would write the route tree.
    configFile: false,
    appType: "custom",
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, watch: null },
  });
  try {
    return await run((await server.ssrLoadModule(file)) as Module);
  } finally {
    await server.close();
  }
}
