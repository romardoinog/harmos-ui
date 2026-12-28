import { renderToString } from "react-dom/server";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import buttonDoc from "../content/components/button";
import lookDoc from "../content/data-table/look";
import { API } from "../generated/api";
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

  // The build writes 404.html from one such page, so the label must not follow the address.
  it.each([
    "/no-such-page",
    "/data-table/no/such/page",
    "/components/no/such/page",
  ])(
    "an address without a route names Harmos UI on the package button: %s",
    async (path) => {
      const html = await renderPage(path);

      expect(html).toContain('aria-label="Harmos UI, choose a package"');
      expect(html).not.toContain('aria-label="Data table, choose a package"');
      expect(html).toContain("This page does not exist");
    },
  );

  it("addresses without a route render the same page", async () => {
    const nested = await renderPage("/data-table/no/such/page");
    const flat = await renderPage("/no-such-page");

    expect(nested).toBe(flat);
  });

  it.each([
    ["/data-table", 'aria-label="Data table, choose a package"'],
    ["/data-table/formulas", 'aria-label="Data table, choose a package"'],
    ["/components/button", 'aria-label="Harmos UI, choose a package"'],
    ["/", 'aria-label="Harmos UI, choose a package"'],
  ])(
    "the package button of a page with a route names its half of the site: %s",
    async (path, label) => {
      const html = await renderPage(path);

      expect(html).toContain(label);
    },
  );

  // The data-table page route has this address, so the page stays in that half.
  it("an unknown page name under /data-table keeps the Data table label", async () => {
    const html = await renderPage("/data-table/nope");

    expect(html).toContain('aria-label="Data table, choose a package"');
    expect(html).toContain("This page does not exist");
  });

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

/** Returns every `<button>` inside a `<nav aria-label="On this page">`. */
function getSectionPickerButtons(html: string): Array<string> {
  const navs = Array.from(
    html.matchAll(/<nav\b[^>]*aria-label="On this page"[^>]*>[\s\S]*?<\/nav>/g),
    (match) => match[0],
  );
  return navs.flatMap((nav) =>
    Array.from(
      nav.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g),
      (match) => match[0],
    ),
  );
}

describe("the section picker", () => {
  it.each([
    { kind: "a component page", path: "/components/button" },
    { kind: "a data table page", path: "/data-table/sorting" },
    { kind: "a guide", path: "/guides/theme" },
    { kind: "an agent guide", path: "/guides/agent-guide" },
  ])("renders a closed section picker on $kind ($path)", async ({ path }) => {
    const html = await renderPage(path);
    const trigger = getSectionPickerButtons(html).find(
      (button) =>
        /^<button\b[^>]*aria-expanded="false"[^>]*>/.test(button) &&
        button.includes("On this page"),
    );

    expect(trigger).toBeDefined();
  });
});

/** Returns the HTML of `<section ... id="...">` for `id`, or null if missing. */
function getSectionById(html: string, id: string): string | null {
  for (const match of html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)) {
    const section = match[0];
    if (section.slice(0, section.indexOf(">")).includes(`id="${id}"`)) {
      return section;
    }
  }
  return null;
}

describe("deferred example cards", () => {
  it("defers example demos on the server while keeping each section, title and description", async () => {
    const html = await renderPage("/components/button");

    expect(html).not.toContain('role="tabpanel"');
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('aria-label="Preview width"');

    expect(buttonDoc.examples.length).toBeGreaterThan(0);
    for (const { file, title, text } of buttonDoc.examples) {
      const section = getSectionById(html, file);
      expect(section).not.toBeNull();
      if (section == null) continue;

      const heading = section.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/);
      expect(heading?.[1]?.replace(/<[^>]+>/g, "")).toBe(title);

      const plainText = section.replace(/<[^>]+>/g, "");
      expect(plainText).toContain(text.replaceAll("`", ""));
    }
  });
});

const HEADER_SECTION_HREFS = [
  "/components",
  "/data-table",
  "/guides/installation",
] as const;

/** Returns the HTML of `<nav aria-label="Main">...</nav>`, or null if missing. */
function getMainNav(html: string): string | null {
  const match = html.match(/<nav\b[^>]*aria-label="Main"[^>]*>[\s\S]*?<\/nav>/);
  return match?.[0] ?? null;
}

/** Returns the opening `<a ...>` tag for `href` inside `nav`, or null if missing. */
function getAnchorOpenTag(nav: string, href: string): string | null {
  for (const match of nav.matchAll(/<a\b[^>]*>/g)) {
    const tag = match[0];
    if (tag.includes(`href="${href}"`)) return tag;
  }
  return null;
}

describe("the header section links", () => {
  it.each([
    { path: "/components/button", activeHref: "/components" },
    { path: "/data-table/sorting", activeHref: "/data-table" },
    { path: "/guides/theme", activeHref: "/guides/installation" },
  ])(
    "marks only $activeHref as current in the main nav on $path",
    async ({ path, activeHref }) => {
      const html = await renderPage(path);
      const nav = getMainNav(html);

      expect(nav).not.toBeNull();
      if (nav == null) return;

      for (const href of HEADER_SECTION_HREFS) {
        const tag = getAnchorOpenTag(nav, href);
        expect(tag).not.toBeNull();
        if (tag == null) continue;

        if (href === activeHref) {
          expect(tag).toContain("aria-current=");
        } else {
          expect(tag).not.toContain("aria-current");
        }
      }
    },
  );

  it.each(["/", "/no-such-page"])(
    "renders the three main nav links with no active section on %s",
    async (path) => {
      const html = await renderPage(path);
      const nav = getMainNav(html);

      expect(nav).not.toBeNull();
      if (nav == null) return;

      for (const href of HEADER_SECTION_HREFS) {
        expect(getAnchorOpenTag(nav, href)).not.toBeNull();
      }
      expect(nav).not.toContain("aria-current");
    },
  );
});

/** Returns the HTML of `<section ... aria-label="Components in use">...</section>`, or null if missing. */
function getShowcaseSection(html: string): string | null {
  const match = html.match(
    /<section\b[^>]*aria-label="Components in use"[^>]*>[\s\S]*?<\/section>/,
  );
  return match?.[0] ?? null;
}

describe("the home page showcase", () => {
  it("loads with no saved alert, notifications on, no Resume button, and a disabled Volume slider", async () => {
    const html = await renderPage("/");
    const showcase = getShowcaseSection(html);

    expect(showcase).not.toBeNull();
    if (showcase == null) return;

    expect(showcase).not.toContain("Your changes are saved.");
    expect(showcase).toContain("Notifications are on");
    expect(showcase).not.toContain(">Resume<");

    const volumeInput = showcase.match(
      /<input\b[^>]*aria-label="Volume"[^>]*>/,
    )?.[0];
    expect(volumeInput).toBeDefined();
    expect(volumeInput).toMatch(/\bdisabled(?:="")?(?=[\s/>])/);
  });
});

/** Returns the `<p>` element containing `text` (with tags stripped), or null if missing. */
function getParagraphContaining(html: string, text: string): string | null {
  for (const match of html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)) {
    const paragraph = match[0];
    if (paragraph.replace(/<[^>]+>/g, "").includes(text)) return paragraph;
  }
  return null;
}

describe("the data table overview", () => {
  it("links to the list view page under the overview example", async () => {
    const html = await renderPage("/data-table");
    const note = getParagraphContaining(
      html,
      "A card shows every column. For a compact card, see ",
    );

    expect(note).not.toBeNull();
    if (note == null) return;

    expect(note).toMatch(
      /<a\b[^>]*href="\/data-table\/list-view"[^>]*>List view and cards<\/a>/,
    );
  });
});

describe("the data table look page", () => {
  it("renders the striped rows example section with its title and description", async () => {
    const html = await renderPage("/data-table/look");
    const section = getSectionById(html, "StripedRows");

    expect(section).not.toBeNull();
    if (section == null) return;

    const heading = section.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/);
    expect(heading?.[1]?.replace(/<[^>]+>/g, "")).toBe("Striped rows");

    const example = lookDoc.examples.find(
      (item) => item.file === "StripedRows",
    );
    expect(example).toBeDefined();
    if (example == null) return;

    const plainText = section.replace(/<[^>]+>/g, "");
    expect(plainText).toContain(example.text.replaceAll("`", ""));
  });

  it("lists the stripedRows prop and places the StripedRows example between Rows and Cells", () => {
    expect(lookDoc.props).toContain("stripedRows");

    const files = lookDoc.examples.map((example) => example.file);
    const rowsIndex = files.indexOf("Rows");
    const stripedIndex = files.indexOf("StripedRows");
    const cellsIndex = files.indexOf("Cells");

    expect(rowsIndex).toBeGreaterThanOrEqual(0);
    expect(stripedIndex).toBe(rowsIndex + 1);
    expect(cellsIndex).toBe(stripedIndex + 1);
  });

  it("exposes stripedRows on DataTable in the generated API", () => {
    const dataTable = API.components.DataTable;

    expect(dataTable).toBeDefined();
    if (dataTable == null) return;

    expect(dataTable.props.map((prop) => prop.name)).toContain("stripedRows");
  });
});
