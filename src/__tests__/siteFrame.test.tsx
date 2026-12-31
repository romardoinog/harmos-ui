import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

const LIBRARY = {
  href: "https://github.com/romardoinog/harmos-ui",
  label: "Open harmos-ui on GitHub",
};

const DATA_TABLE = {
  href: "https://github.com/romardoinog/harmos-ui-data-table",
  label: "Open harmos-ui-data-table on GitHub",
};

const COPYRIGHT = "Copyright © 2026 Romar George Doinog. All rights reserved.";

/**
 * Renders one address and parses the content of its `<body>`. The tests stay in the `node`
 * environment, so the page renders as in the build, and this window only reads the HTML.
 */
const renderBody = async (path: string) => {
  const html = await renderPage(path);
  const content = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/)?.[1];
  if (content == null) {
    throw new Error(`The page ${path} has no body.`);
  }
  const { body } = new Window().document;
  body.innerHTML = content;
  return body;
};

/** The GitHub links of the app bar, which is the first `<header>` of the page. */
const renderGitHubLinks = async (path: string) => {
  const body = await renderBody(path);
  const appBar = body.querySelector("header");
  if (appBar == null) {
    throw new Error(`The page ${path} has no header.`);
  }
  return Array.from(appBar.querySelectorAll("a")).filter(
    (link) =>
      link.getAttribute("href")?.startsWith("https://github.com/") === true,
  );
};

describe("the GitHub link of the site header", () => {
  it.each([
    ["/", LIBRARY.href],
    ["/components", LIBRARY.href],
    ["/components/button", LIBRARY.href],
    ["/guides/installation", LIBRARY.href],
    ["/guides/agent-guide", LIBRARY.href],
    ["/components/no-such-page", LIBRARY.href],
    ["/data-table", DATA_TABLE.href],
    ["/data-table/sorting", DATA_TABLE.href],
    ["/data-table/agent-guide", DATA_TABLE.href],
    ["/data-table/no-such-page", DATA_TABLE.href],
  ])("leads from %s to %s", async (path, href) => {
    const links = await renderGitHubLinks(path);

    expect(links.map((link) => link.getAttribute("href"))).toEqual([href]);
  });

  it.each([
    ["/", LIBRARY.label],
    ["/data-table/sorting", DATA_TABLE.label],
  ])(
    "is an icon link in the same tab, named for the repository of %s: %s",
    async (path, label) => {
      const links = await renderGitHubLinks(path);

      expect(links).toHaveLength(1);
      const link = links[0];
      if (link == null) return;
      expect({
        label: link.getAttribute("aria-label"),
        target: link.getAttribute("target"),
        text: link.textContent,
      }).toEqual({ label, target: null, text: "" });
      expect(link.querySelectorAll('svg[aria-hidden="true"]').length).toBe(1);
    },
  );

  // The build writes one `404.html` for every address that no route has, so the link must not
  // change with the address.
  it.each(["/no-such-page", "/data-table/no/such/page"])(
    "leads to harmos-ui on the page for the unknown address %s",
    async (path) => {
      const links = await renderGitHubLinks(path);

      expect(
        links.map((link) => ({
          href: link.getAttribute("href"),
          label: link.getAttribute("aria-label"),
        })),
      ).toEqual([LIBRARY]);
    },
  );
});

describe("the copyright line of the site", () => {
  it.each([
    "/",
    "/guides/installation",
    "/components/button",
    "/data-table/sorting",
    "/no-such-page",
    "/components/nope",
  ])(
    "stands once in a footer without controls, outside the skip target: %s",
    async (path) => {
      const body = await renderBody(path);

      const footers = Array.from(body.querySelectorAll("footer"));

      expect(footers).toHaveLength(1);
      const footer = footers[0];
      if (footer == null) return;
      expect(footer.textContent.trim()).toBe(COPYRIGHT);
      expect(footer.querySelectorAll("a, button").length).toBe(0);
      expect(footer.closest('[id="content"]')).toBeNull();
    },
  );
});
