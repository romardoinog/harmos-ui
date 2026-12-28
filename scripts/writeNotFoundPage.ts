import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/*
 * Writes `dist/client/404.html`, the file that a static host serves for an address without a
 * page. The build writes a file only for an address that answers 200, so this script asks the
 * built server for an address without a route. Run it after `vite build`.
 */

const SERVER = new URL("../dist/server/server.js", import.meta.url);
const OUTPUT = new URL("../dist/client/404.html", import.meta.url);
/**
 * An address without a route. No part of the page for it follows the address
 * (`src/hooks/useIsUnknownPath.ts`), so the file fits every unknown address.
 */
const UNKNOWN_ADDRESS = "http://localhost/404";

/** The entry of the server build. The build asks it for each page in the same way. */
interface ServerEntry {
  default: { fetch: (request: Request) => Promise<Response> };
}

if (!existsSync(SERVER)) {
  console.error(`There is no server build in ${fileURLToPath(SERVER)}.`);
  process.exit(1);
}
// The build sets the same variable while it asks the server for the pages.
process.env.TSS_PRERENDERING = "true";
// The address is a variable, so the type-check does not look for a file that only a build writes.
const entry: ServerEntry = await import(SERVER.href);
const response = await entry.default.fetch(new Request(UNKNOWN_ADDRESS));
if (response.status !== 404) {
  // A route now has this address, so the answer is a page and not the "not found" page.
  console.error(
    `${UNKNOWN_ADDRESS} answers ${response.status} and not 404. Give the script another address.`,
  );
  process.exit(1);
}
writeFileSync(OUTPUT, await response.text());
console.log("Wrote the page for an unknown address to dist/client/404.html.");
