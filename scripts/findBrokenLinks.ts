import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** A page of the build. */
interface BuiltPage {
  /** The addresses in the `href` of the links. */
  links: ReadonlySet<string>;
  /** The `id`s that a `#` in an address can lead to. */
  ids: ReadonlySet<string>;
}

/** Returns the first group of each match, without a value that comes twice. */
function readAll(html: string, pattern: RegExp): ReadonlySet<string> {
  const values = [...html.matchAll(pattern)].map(([, value = ""]) =>
    value.replaceAll("&amp;", "&"),
  );
  return new Set(values);
}

/** Reads each `index.html` of the build. The key is the address of the page, as `/components/button`. */
function readBuiltPages(folder: string): ReadonlyMap<string, BuiltPage> {
  const pages = new Map<string, BuiltPage>();
  for (const file of readdirSync(folder, {
    recursive: true,
    encoding: "utf8",
  })) {
    if (!/(^|[\\/])index\.html$/.test(file)) continue;
    const parent = dirname(file).replaceAll("\\", "/");
    const html = readFileSync(join(folder, file), "utf8");
    pages.set(parent === "." ? "/" : `/${parent}`, {
      links: readAll(html, /<a\s[^>]*?\bhref="([^"]*)"/g),
      ids: readAll(html, /\sid="([^"]+)"/g),
    });
  }
  return pages;
}

/**
 * Returns one message for each link of the built pages that leads to no page, to no file or to no
 * `id`. It skips the links to other sites.
 */
export function findBrokenLinks(folder: string): ReadonlyArray<string> {
  const pages = readBuiltPages(folder);
  const problems: Array<string> = [];
  for (const [address, { links }] of pages) {
    for (const link of links) {
      // The page is the base, so `#example` leads to the same page.
      const url = new URL(link, `http://site${address}`);
      if (url.host !== "site") continue;
      const path = url.pathname.replace(/(.)\/$/, "$1");
      const hash = decodeURIComponent(url.hash.slice(1));
      const target = pages.get(path) ?? null;
      const isFile = /\.\w+$/.test(path) && existsSync(join(folder, path));
      if (target == null && !isFile) {
        problems.push(`${address}: the link "${link}" leads to no page.`);
      } else if (target != null && hash !== "" && !target.ids.has(hash)) {
        problems.push(`${address}: the link "${link}" leads to no id.`);
      }
    }
  }
  return problems;
}
