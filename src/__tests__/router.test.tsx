import { renderToString } from "react-dom/server";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { DATA_TABLE_GROUPS, GROUPS } from "../constants/groups";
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

/** Returns the HTML of every `<nav aria-label="Pages">`, the menu at the side. */
function getMenus(html: string): Array<string> {
  return Array.from(
    html.matchAll(/<nav\b[^>]*aria-label="Pages"[^>]*>[\s\S]*?<\/nav>/g),
    (match) => match[0],
  );
}

/** Returns the address and the text of every link in an HTML fragment, in order. */
function getLinks(fragment: string): Array<{ href: string; text: string }> {
  return Array.from(
    fragment.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g),
    (match) => ({
      href: match[1]?.match(/\bhref="([^"]*)"/)?.[1] ?? "",
      text: (match[2] ?? "").replace(/<[^>]+>/g, ""),
    }),
  );
}

/** Returns the address of every link in the menu at the side. */
function getMenuLinks(html: string): Array<string> {
  return getLinks(getMenus(html)[0] ?? "").map(({ href }) => href);
}

/** Returns the opening tag and the text of every `<button>` in an HTML fragment, in order. */
function getButtons(
  fragment: string,
): Array<{ openTag: string; text: string }> {
  return Array.from(
    fragment.matchAll(/(<button\b[^>]*>)([\s\S]*?)<\/button>/g),
    (match) => ({
      openTag: match[1] ?? "",
      text: (match[2] ?? "").replace(/<[^>]+>/g, ""),
    }),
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
    const componentsPage = await renderPage("/components");
    const dataTablePage = await renderPage("/data-table");
    const componentLinks = getMenuLinks(componentsPage);
    const dataTableLinks = getMenuLinks(dataTablePage);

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

    // The menu of a data table page holds every page of the site.
    expect(dataTableLinks).toEqual(expect.arrayContaining(componentLinks));

    // Each page renders once: the two pages above are already here.
    const rendered = new Map([
      ["/components", componentsPage],
      ["/data-table", dataTablePage],
    ]);
    const brokenPages: Array<string> = [];
    for (const path of new Set([...componentLinks, ...dataTableLinks])) {
      // A page that throws joins the list, so that the failure names it.
      try {
        const html = rendered.get(path) ?? (await renderPage(path));
        if (isPageBroken(html)) brokenPages.push(path);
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

  it("treats /guides/from-material-ui as an unknown page", async () => {
    const html = await renderPage("/guides/from-material-ui");

    expect(html).toContain("This page does not exist");
    expect(html).toContain("Page not found | Harmos UI");
  });

  it.each([
    "/no-such-page",
    "/data-table/no/such/page",
    "/components/no/such/page",
  ])(
    "an address without a route shows the not-found page: %s",
    async (path) => {
      const html = await renderPage(path);

      expect(html).toContain("This page does not exist");
    },
  );

  it("addresses without a route render the same page", async () => {
    const nested = await renderPage("/data-table/no/such/page");
    const flat = await renderPage("/no-such-page");

    expect(nested).toBe(flat);
  });

  it.each(["/", "/components/button", "/data-table", "/no-such-page"])(
    "no package dropdown is on the page: %s",
    async (path) => {
      const html = await renderPage(path);

      expect(html).not.toContain("choose a package");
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

/** Returns the HTML of `<nav aria-label="Main">...</nav>`, or null if missing. */
function getMainNav(html: string): string | null {
  const match = html.match(/<nav\b[^>]*aria-label="Main"[^>]*>[\s\S]*?<\/nav>/);
  return match?.[0] ?? null;
}

/** Returns the HTML of the app bar, the first `<header>` of the page, or null if missing. */
function getAppBar(html: string): string | null {
  return html.match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0] ?? null;
}

describe("the header section links", () => {
  it.each(["/", "/data-table/sorting"])(
    "holds exactly Guides, then Components, in the main nav on %s",
    async (path) => {
      const nav = getMainNav(await renderPage(path));

      expect(nav).not.toBeNull();
      if (nav == null) return;

      expect(getLinks(nav)).toEqual([
        { href: "/guides/installation", text: "Guides" },
        { href: "/components", text: "Components" },
      ]);
    },
  );

  it.each([
    { path: "/components", current: ["/components"] },
    { path: "/components/button", current: ["/components"] },
    { path: "/data-table", current: ["/components"] },
    { path: "/data-table/sorting", current: ["/components"] },
    { path: "/guides/theme", current: ["/guides/installation"] },
    { path: "/", current: [] },
    { path: "/no-such-page", current: [] },
  ])(
    "marks $current as current in the main nav on $path",
    async ({ path, current }) => {
      const nav = getMainNav(await renderPage(path));

      expect(nav).not.toBeNull();
      if (nav == null) return;

      const links = Array.from(
        nav.matchAll(/<a\b[^>]*>/g),
        (match) => match[0],
      );
      expect(links.length).toBeGreaterThan(0);
      const marked = links
        .filter((tag) => tag.includes("aria-current"))
        .map((tag) => tag.match(/\bhref="([^"]*)"/)?.[1]);
      expect(marked).toEqual(current);
    },
  );

  it.each(["/", "/data-table/sorting"])(
    "links the logo and the name HARMOS UI to the home page with one link on %s",
    async (path) => {
      const appBar = getAppBar(await renderPage(path));

      expect(appBar).not.toBeNull();
      if (appBar == null) return;

      const homeLinks = Array.from(
        appBar.matchAll(/<a\b[^>]*\bhref="\/"[^>]*>[\s\S]*?<\/a>/g),
        (match) => match[0],
      );
      expect(homeLinks).toHaveLength(1);
      expect(getLinks(homeLinks[0] ?? "")).toEqual([
        { href: "/", text: "HARMOS UI" },
      ]);
      expect(homeLinks[0]).toContain("<svg");
    },
  );
});

describe("the menu of the docs pages", () => {
  it("holds the components, the guides and the data table on a data table page", async () => {
    const html = await renderPage("/data-table/sorting");

    expect(getMenus(html)).toHaveLength(1);
    expect(getMenuLinks(html)).toEqual(
      expect.arrayContaining([
        "/components",
        "/components/button",
        "/guides/installation",
        "/data-table",
        "/data-table/start",
        "/data-table/agent-guide",
      ]),
    );
  });

  it("names the link to each overview Overview", async () => {
    const menu = getMenus(await renderPage("/data-table/sorting"))[0];

    expect(menu).toBeDefined();
    if (menu == null) return;

    const links = getLinks(menu);
    expect(links).toContainEqual({ href: "/components", text: "Overview" });
    expect(links).toContainEqual({ href: "/data-table", text: "Overview" });
  });

  it("orders Guides, the groups of components, then Data table with its groups", async () => {
    const menu = getMenus(await renderPage("/data-table/sorting"))[0];

    expect(menu).toBeDefined();
    if (menu == null) return;

    expect(getButtons(menu).map(({ text }) => text)).toEqual([
      "Guides",
      ...GROUPS,
      "Data table",
      ...DATA_TABLE_GROUPS,
    ]);
  });

  it.each([
    { path: "/data-table", expanded: "true" },
    { path: "/data-table/sorting", expanded: "true" },
    { path: "/data-table/agent-guide", expanded: "true" },
    { path: "/components", expanded: "false" },
    { path: "/components/button", expanded: "false" },
    { path: "/guides/theme", expanded: "false" },
  ])(
    "renders the Data table category with aria-expanded=$expanded on $path",
    async ({ path, expanded }) => {
      const menu = getMenus(await renderPage(path))[0];

      expect(menu).toBeDefined();
      if (menu == null) return;

      const category = getButtons(menu).find(
        ({ text }) => text === "Data table",
      );
      expect(category).toBeDefined();
      expect(category?.openTag).toContain(`aria-expanded="${expanded}"`);
      const holdsDataTableLinks = getLinks(menu).some(({ href }) =>
        href.startsWith("/data-table"),
      );
      expect(holdsDataTableLinks).toBe(expanded === "true");
    },
  );

  it("marks the menu entry of /data-table/sorting/ as current when the address ends with a slash", async () => {
    // On a static host, a page opens in the browser with a slash at the end of its address.
    // Preserving the slash keeps it in `location.pathname` during a server render too.
    const router = createRouter({
      ...getRouter().options,
      history: createMemoryHistory({
        initialEntries: ["/data-table/sorting/"],
      }),
      trailingSlash: "preserve",
    });
    await router.load();
    expect(router.state.location.pathname).toBe("/data-table/sorting/");

    const withSlash = getMenus(
      renderToString(<RouterProvider router={router} />),
    )[0];
    const withoutSlash = getMenus(await renderPage("/data-table/sorting"))[0];

    expect(withSlash).toBeDefined();
    expect(withoutSlash).toBeDefined();
    if (withSlash == null || withoutSlash == null) return;

    const category = getButtons(withSlash).find(
      ({ text }) => text === "Data table",
    );
    expect(category?.openTag).toContain('aria-expanded="true"');

    const links = Array.from(
      withSlash.matchAll(/<a\b[^>]*>/g),
      (match) => match[0],
    );
    const currentLinks = links
      .filter((tag) => tag.includes('aria-current="page"'))
      .map((tag) => tag.match(/\bhref="([^"]*)"/)?.[1]);
    expect(currentLinks).toEqual(["/data-table/sorting"]);

    const sortingTag = links.find((tag) =>
      tag.includes('href="/data-table/sorting"'),
    );
    const expectedTag = Array.from(
      withoutSlash.matchAll(/<a\b[^>]*>/g),
      (match) => match[0],
    ).find((tag) => tag.includes('href="/data-table/sorting"'));

    expect(sortingTag).toBeDefined();
    expect(sortingTag).toBe(expectedTag);
  });
});

/** Returns the HTML of `<main>`, or an empty string if missing. */
function getMain(html: string): string {
  return html.match(/<main\b[^>]*>[\s\S]*<\/main>/)?.[0] ?? "";
}

/** Returns the text of every heading below level 1 in an HTML fragment, in order. */
function getSubheadings(fragment: string): Array<string> {
  return Array.from(
    fragment.matchAll(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/g),
    (match) => (match[2] ?? "").replace(/<[^>]+>/g, ""),
  );
}

/** Returns the level and text of every heading (`h1` to `h6`) in an HTML fragment, in order. */
function getHeadings(fragment: string): Array<{ level: number; text: string }> {
  return Array.from(
    fragment.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g),
    (match) => ({
      level: Number(match[1]),
      text: (match[2] ?? "").replace(/<[^>]+>/g, ""),
    }),
  );
}

/** Returns the HTML after the `h2` heading "Every component", or null if missing. */
function sliceAfterEveryComponent(html: string): string | null {
  const headingEnd = "Every component</h2>";
  const headingStart = html.indexOf(headingEnd);
  if (headingStart === -1) return null;
  return html.slice(headingStart + headingEnd.length);
}

describe("the list of every page", () => {
  it("is the same on the home page and on /components, with the data table after the components", async () => {
    const home = getMain(await renderPage("/"));
    const index = getMain(await renderPage("/components"));
    const homeList = sliceAfterEveryComponent(home);
    const indexList = sliceAfterEveryComponent(index);

    expect(homeList).not.toBeNull();
    expect(indexList).not.toBeNull();
    if (homeList == null || indexList == null) return;

    const links = getLinks(indexList);
    const hrefs = links.map(({ href }) => href);

    expect(hrefs).toContain("/components/button");
    expect(hrefs).toContain("/data-table/sorting");
    expect(getLinks(homeList)).toEqual(links);
    expect(
      hrefs.findIndex((href) => href.startsWith("/data-table")),
    ).toBeGreaterThan(
      hrefs.findLastIndex((href) => href.startsWith("/components/")),
    );

    const headings = [...GROUPS, "Data table", ...DATA_TABLE_GROUPS];
    expect(getSubheadings(homeList)).toEqual(headings);
    expect(getSubheadings(indexList)).toEqual(headings);
  });
});

describe("the heading levels", () => {
  it.each(["/", "/components", "/data-table"])(
    "starts with one h1 and never skips a heading level inside <main> on %s",
    async (path) => {
      const main = getMain(await renderPage(path));
      const headings = getHeadings(main);

      expect(headings[0]?.level).toBe(1);
      expect(headings.filter(({ level }) => level === 1)).toHaveLength(1);

      const skipped: Array<string> = [];
      for (let index = 1; index < headings.length; index += 1) {
        const previous = headings[index - 1];
        const current = headings[index];
        if (previous && current && current.level > previous.level + 1) {
          skipped.push(
            `h${previous.level} "${previous.text}" -> h${current.level} "${current.text}"`,
          );
        }
      }
      expect(skipped).toEqual([]);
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

describe("the agent button", () => {
  it.each([
    "/components/button",
    "/data-table/sorting",
    "/guides/theme",
    "/guides/agent-guide",
    "/data-table/agent-guide",
  ])(
    "renders one Copy as prompt button and one agent menu button on %s",
    async (path) => {
      const buttons = getButtons(await renderPage(path));
      const copyButtons = buttons.filter(
        ({ text }) => text === "Copy as prompt",
      );
      const menuButtons = buttons.filter(
        ({ openTag }) =>
          openTag.match(/\baria-label="([^"]*)"/)?.[1] ===
          "More ways to use this page with an agent",
      );

      expect(copyButtons).toHaveLength(1);
      expect(menuButtons).toHaveLength(1);
    },
  );

  it.each(["/", "/components", "/data-table"])(
    "renders neither agent button on %s",
    async (path) => {
      const buttons = getButtons(await renderPage(path));
      const copyButtons = buttons.filter(
        ({ text }) => text === "Copy as prompt",
      );
      const menuButtons = buttons.filter(
        ({ openTag }) =>
          openTag.match(/\baria-label="([^"]*)"/)?.[1] ===
          "More ways to use this page with an agent",
      );

      expect(copyButtons).toHaveLength(0);
      expect(menuButtons).toHaveLength(0);
    },
  );
});

describe("the home page skill command", () => {
  it("shows npx skills add romardoinog/harmos-ui-skill", async () => {
    const plainText = getMain(await renderPage("/")).replace(/<[^>]+>/g, "");

    expect(plainText).toContain("npx skills add romardoinog/harmos-ui-skill");
  });
});
