import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

const PATHS = ["/", "/components/button", "/data-table/search"];

/** The names of the three parts of the site, as the app bar showed them. */
const PART_LINKS: ReadonlyArray<string> = [
  "Guides",
  "Components",
  "Data Table",
];

/** Renders one address and returns the app bar, which is the first `<header>` of the page. */
const renderAppBar = async (path: string) => {
  const html = await renderPage(path);
  const content = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/)?.[1];
  if (content == null) {
    throw new Error(`The page ${path} has no body.`);
  }
  const { body } = new Window().document;
  body.innerHTML = content;
  const appBar = body.querySelector("header");
  if (appBar == null) {
    throw new Error(`The page ${path} has no header.`);
  }
  return appBar;
};

describe("the app bar without the links to the parts of the site", () => {
  it.each(PATHS)(
    "holds no Main navigation and no link to Guides, Components or Data Table on %s",
    async (path) => {
      const appBar = await renderAppBar(path);

      const partLinks = Array.from(appBar.querySelectorAll("a"), (link) =>
        link.textContent.trim(),
      ).filter((text) => PART_LINKS.includes(text));

      expect(appBar.querySelectorAll('nav[aria-label="Main"]').length).toBe(0);
      expect(partLinks).toEqual([]);
    },
  );

  it.each(PATHS)(
    "keeps one brand link, search button, GitHub link and dark mode button on %s",
    async (path) => {
      const appBar = await renderAppBar(path);

      const brandLinks = Array.from(appBar.querySelectorAll('a[href="/"]'));

      expect(brandLinks.map((link) => link.textContent.trim())).toEqual([
        "HARMOS UI",
      ]);
      expect(
        appBar.querySelectorAll('button[aria-keyshortcuts="Control+K /"]')
          .length,
      ).toBe(1);
      expect(
        appBar.querySelectorAll(
          'a[href="https://github.com/romardoinog/harmos-ui"]',
        ).length,
      ).toBe(1);
      expect(
        appBar.querySelectorAll('button[aria-label="Use dark mode"]').length,
      ).toBe(1);
    },
  );
});
