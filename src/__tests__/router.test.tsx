import { renderToString } from "react-dom/server";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { getRouter } from "../router";

/** Renders one address to an HTML string without a browser, as the build does. */
async function renderPage(path: string): Promise<string> {
  const router = getRouter();
  router.update({ history: createMemoryHistory({ initialEntries: [path] }) });
  await router.load();
  return renderToString(<RouterProvider router={router} />);
}

/** Returns the address of every link in the menu at the side. */
function getMenuLinks(html: string): Array<string> {
  const start = html.indexOf('<nav aria-label="Pages"');
  if (start === -1) return [];
  const menu = html.slice(start, html.indexOf("</nav>", start));
  return Array.from(
    menu.matchAll(/href="([^"]*)"/g),
    (match) => match[1] ?? "",
  );
}

function isPageBroken(html: string): boolean {
  return (
    !html.includes("<h1") ||
    html.includes("This page does not exist") ||
    html.includes("Page not found | Harmos UI")
  );
}

describe("the pages of the site", () => {
  // The test renders about 155 pages, which takes longer than the default of 5 seconds.
  it("every page of the menu has a route", { timeout: 120_000 }, async () => {
    const componentLinks = getMenuLinks(await renderPage("/components"));
    const dataTableLinks = getMenuLinks(await renderPage("/data-table"));

    expect(componentLinks.length).toBeGreaterThan(10);
    expect(dataTableLinks.length).toBeGreaterThan(10);
    expect(componentLinks).toEqual(
      expect.arrayContaining([
        "/components",
        "/guides/installation",
        "/guides/agent-guide",
        "/components/button",
      ]),
    );
    expect(dataTableLinks).toEqual(
      expect.arrayContaining([
        "/data-table",
        "/data-table/start",
        "/data-table/agent-guide",
      ]),
    );

    const brokenPages: Array<string> = [];
    for (const path of [...componentLinks, ...dataTableLinks]) {
      // A page that throws joins the list, so that the failure names it.
      try {
        if (isPageBroken(await renderPage(path))) brokenPages.push(path);
      } catch (error) {
        brokenPages.push(`${path}: ${String(error)}`);
      }
    }
    expect(brokenPages).toEqual([]);
  });

  it.each(["/nope", "/components/nope", "/guides/nope", "/data-table/nope"])(
    "an address without a page shows the not-found page: %s",
    async (path) => {
      const html = await renderPage(path);

      expect(html).toContain("This page does not exist");
      expect(html).toContain("Page not found | Harmos UI");
    },
  );

  it("the build renders the home page in light mode with the Ctrl K label", async () => {
    const html = await renderPage("/");

    expect(html).toContain('aria-label="Use dark mode"');
    expect(html).not.toContain('aria-label="Use light mode"');
    expect(html).toContain("Ctrl K");
  });

  it("the document holds the script of the colour mode", async () => {
    const html = await renderPage("/");

    expect(html).toContain('<html lang="en"');
    expect(html).toContain('localStorage.getItem("harmos-ui-mode")');
  });

  it.each([
    ["/", "<title>Harmos UI</title>"],
    ["/components", "<title>Components | Harmos UI</title>"],
    ["/data-table", "<title>Data table | Harmos UI</title>"],
    ["/components/button", "<title>Button | Harmos UI</title>"],
    ["/guides/theme", "<title>Theme | Harmos UI</title>"],
    ["/guides/agent-guide", "<title>Agent guide | Harmos UI</title>"],
    ["/data-table/formulas", "<title>Formulas | Harmos UI</title>"],
  ])("each kind of page has its title: %s", async (path, title) => {
    const html = await renderPage(path);

    expect(html).toContain(title);
  });
});
