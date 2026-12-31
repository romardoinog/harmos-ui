import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

import { readFileSync } from "node:fs";
import { join } from "node:path";

const REPOSITORY = {
  href: "https://github.com/romardoinog/harmos-ui",
  label: "Open harmos-ui on GitHub",
};

const COPYRIGHT = "Copyright © 2026 Romar George Doinog. All rights reserved.";

/** Reads the version from the `package.json` of a package, so a new version does not break the test. */
const readVersion = (folder: string): string => {
  const path = join(
    import.meta.dirname,
    "../../../packages",
    folder,
    "package.json",
  );
  const manifest: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    typeof manifest !== "object" ||
    manifest == null ||
    !("version" in manifest) ||
    typeof manifest.version !== "string"
  ) {
    throw new Error(`The file ${path} has no version.`);
  }
  return manifest.version;
};

const VERSION_LINE = `HARMOS UI ${readVersion("harmos-ui")} · Data table ${readVersion("harmos-ui-data-table")}`;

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
    "/",
    "/components",
    "/components/button",
    "/guides/installation",
    "/guides/agent-guide",
    "/components/no-such-page",
    "/data-table",
    "/data-table/sorting",
    "/data-table/agent-guide",
    "/data-table/no-such-page",
  ])("leads from %s to the repository of the site", async (path) => {
    const links = await renderGitHubLinks(path);

    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      REPOSITORY.href,
    ]);
  });

  it.each(["/", "/data-table/sorting"])(
    "is an icon link in the same tab on %s, named for the repository of the site",
    async (path) => {
      const links = await renderGitHubLinks(path);

      expect(links).toHaveLength(1);
      const link = links[0];
      if (link == null) return;
      expect({
        label: link.getAttribute("aria-label"),
        target: link.getAttribute("target"),
        text: link.textContent,
      }).toEqual({ label: REPOSITORY.label, target: null, text: "" });
      expect(link.querySelectorAll('svg[aria-hidden="true"]').length).toBe(1);
    },
  );

  // The build writes one `404.html` for every address that no route has, so the link must not
  // change with the address.
  it.each(["/no-such-page", "/data-table/no/such/page"])(
    "leads to the repository of the site on the page for the unknown address %s",
    async (path) => {
      const links = await renderGitHubLinks(path);

      expect(
        links.map((link) => ({
          href: link.getAttribute("href"),
          label: link.getAttribute("aria-label"),
        })),
      ).toEqual([REPOSITORY]);
    },
  );
});

describe("the footer of the site", () => {
  it.each([
    "/",
    "/guides/installation",
    "/components/button",
    "/data-table/sorting",
    "/no-such-page",
    "/components/nope",
  ])(
    "shows the copyright line and then the version line, once, without controls, outside the skip target: %s",
    async (path) => {
      const body = await renderBody(path);

      const footers = Array.from(body.querySelectorAll("footer"));

      expect(footers).toHaveLength(1);
      const footer = footers[0];
      if (footer == null) return;
      expect(
        Array.from(footer.children, (child) => child.textContent.trim()),
      ).toEqual([COPYRIGHT, VERSION_LINE]);
      expect(footer.querySelectorAll("a, button").length).toBe(0);
      expect(footer.closest('[id="content"]')).toBeNull();
    },
  );
});
