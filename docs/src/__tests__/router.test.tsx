import { renderToString } from "react-dom/server";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import {
  DATA_TABLE_GROUPS,
  DATA_TABLE_SECTIONS,
  GROUPS,
} from "../constants/groups";
import { COMPONENT_DOCS } from "../content/componentDocs";
import buttonDoc from "../content/components/button";
import lookDoc from "../content/data-table/look";
import overlaysDoc from "../content/data-table/overlays";
import toolbarDoc from "../content/data-table/toolbar";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";
import { NAV_CATEGORIES, type NavGroup } from "../content/navCategories";
import { DATA_TABLE_PAGES_BY_SECTION } from "../content/pageGroups";
import { API } from "../generated/api";
import { getRouter } from "../router";
import { type DataTableDoc } from "../types/docs.types";

/** Expected titles for the labels on the rendered pages. */
const EXPECTED_TITLES: Readonly<Record<string, string>> = {
  Inputs: "Inputs",
  "Data display": "Data Display",
  Feedback: "Feedback",
  Surfaces: "Surfaces",
  Navigation: "Navigation",
  Layout: "Layout",
  Chat: "Chat",
  Utilities: "Utilities",
  Start: "Start",
  Features: "Features",
  Columns: "Columns",
  Rows: "Rows",
  "Sort, filter and page": "Sort, Filter and Page",
  Selection: "Selection",
  Editing: "Editing",
  "Grouping and analysis": "Grouping and Analysis",
  "Server data": "Server Data",
  Export: "Export",
  Components: "Components",
  Customization: "Customization",
  Variants: "Variants",
  Colours: "Colours",
  Sizes: "Sizes",
  Icons: "Icons",
  Loading: "Loading",
  Links: "Links",
  "Your own variant": "Your Own Variant",
  "Add a button": "Add a Button",
  "Choose the parts": "Choose the Parts",
  "Your own button": "Your Own Button",
  "Change a part": "Change a Part",
  "Another toolbar for selected rows": "Another Toolbar for Selected Rows",
  "Every state": "Every State",
  "Rows that did not load": "Rows That Did Not Load",
  "Your own text and button": "Your Own Text and Button",
  "Outside of a table": "Outside of a Table",
};

function expectedTitle(title: string): string {
  const expected = EXPECTED_TITLES[title];
  if (expected === undefined) {
    throw new Error(`No expected title is defined for "${title}".`);
  }
  return expected;
}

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

/** Returns every `<button>` and `<p>` label in the menu, in order. */
function getMenuLabels(
  menu: string,
): Array<{ tag: "button" | "p"; text: string }> {
  return Array.from(
    menu.matchAll(/<(button|p)\b[^>]*>([\s\S]*?)<\/\1>/g),
    (match) => ({
      tag: match[1] === "p" ? "p" : "button",
      text: (match[2] ?? "").replace(/<[^>]+>/g, ""),
    }),
  );
}

/** Returns every page path listed in `groups` and the groups below them, in menu order. */
function getNavPaths(
  groups: ReadonlyArray<NavGroup> = NAV_CATEGORIES,
): Array<string> {
  return groups.flatMap(({ pages, groups: children }) => [
    ...pages.map(({ path }) => path),
    ...getNavPaths(children),
  ]);
}

/** Returns the open titles, closed titles, visible page paths and hidden page paths for `openKeys`. */
function getVisibleMenuState(
  openKeys: ReadonlySet<string>,
  groups: ReadonlyArray<NavGroup> = NAV_CATEGORIES,
): {
  expanded: Array<string>;
  collapsed: Array<string>;
  visiblePaths: Array<string>;
  hiddenPaths: Array<string>;
} {
  const expanded: Array<string> = [];
  const collapsed: Array<string> = [];
  const visiblePaths: Array<string> = [];
  const hiddenPaths: Array<string> = [];

  for (const group of groups) {
    if (openKeys.has(group.key)) {
      expanded.push(group.title);
      visiblePaths.push(...group.pages.map(({ path }) => path));
      const child = getVisibleMenuState(openKeys, group.groups);
      expanded.push(...child.expanded);
      collapsed.push(...child.collapsed);
      visiblePaths.push(...child.visiblePaths);
      hiddenPaths.push(...child.hiddenPaths);
    } else {
      collapsed.push(group.title);
      hiddenPaths.push(...getNavPaths([group]));
    }
  }

  return { expanded, collapsed, visiblePaths, hiddenPaths };
}

/** Returns the HTML after the closing `</header>` tag, or null if missing. */
function getContentAfterHeader(html: string): string | null {
  const headerEnd = "</header>";
  const start = html.indexOf(headerEnd);
  if (start === -1) return null;
  return html.slice(start + headerEnd.length);
}

function isPageBroken(html: string): boolean {
  return (
    !html.includes("<h1") ||
    html.includes("This page does not exist") ||
    html.includes("Page not found | HARMOS UI")
  );
}

describe("the pages of the site", () => {
  // The test renders about 155 pages, which takes longer than the default of 5 seconds.
  it("every page of the menu has a route", { timeout: 120_000 }, async () => {
    const paths = getNavPaths();

    expect(paths.length).toBeGreaterThan(10);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toEqual(
      expect.arrayContaining([
        "/components",
        "/guides/installation",
        "/guides/agent-guide",
        "/components/button",
        "/data-table",
        "/data-table/start",
        "/data-table/parts",
        "/data-table/agent-guide",
      ]),
    );

    const brokenPages: Array<string> = [];
    for (const path of paths) {
      // A page that throws joins the list, so that the failure names it.
      try {
        const html = await renderPage(path);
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
      expect(html).toContain("Page not found | HARMOS UI");
    },
  );

  it.each([
    { path: "/nope", inMain: false },
    { path: "/components/nope", inMain: true },
  ])(
    "shows the picture, Error 404, and links to / and /components on the not-found page ($path)",
    async ({ path, inMain }) => {
      const html = await renderPage(path);
      const body = inMain ? getMain(html) : getContentAfterHeader(html);

      expect(body).not.toBeNull();
      if (body == null) return;

      expect(body).toContain("<svg");
      expect(body).toContain("Error 404");
      expect(getLinks(body)).toEqual([
        { href: "/", text: "Go to the start page" },
        { href: "/components", text: "See all components" },
      ]);
    },
  );

  it("treats /guides/from-material-ui as an unknown page", async () => {
    const html = await renderPage("/guides/from-material-ui");

    expect(html).toContain("This page does not exist");
    expect(html).toContain("Page not found | HARMOS UI");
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

  it("the build names the search button by its visible text", async () => {
    const html = await renderPage("/");
    const searchButtons = getButtons(html).filter(({ openTag }) =>
      openTag.includes('aria-keyshortcuts="Control+K /"'),
    );

    expect(searchButtons).toHaveLength(1);
    expect(searchButtons[0]?.text).toBe("Search Ctrl K");
    expect(searchButtons[0]?.openTag).not.toContain('aria-label="Search"');
  });

  it("the document holds the script of the colour mode", async () => {
    const html = await renderPage("/");

    expect(html).toContain('<html lang="en"');
    expect(html).toContain('localStorage.getItem("harmos-ui-mode")');
  });

  it.each([
    ["/", "<title>HARMOS UI</title>"],
    ["/components", "<title>Components | HARMOS UI</title>"],
    ["/data-table", "<title>Data Table | HARMOS UI</title>"],
    ["/components/button", "<title>Button | HARMOS UI</title>"],
    ["/guides/theme", "<title>Theme | HARMOS UI</title>"],
    ["/guides/agent-guide", "<title>Agent Guide | HARMOS UI</title>"],
    [
      "/data-table/formulas",
      "<title>Formulas | Data Table | HARMOS UI</title>",
    ],
    [
      "/data-table/overlays",
      "<title>Overlays | Data Table | HARMOS UI</title>",
    ],
  ])("each kind of page has its title: %s", async (path, title) => {
    const html = await renderPage(path);

    expect(html).toContain(title);
  });
});

const ON_THIS_PAGE = "On This Page";

/** Returns the HTML of every `<nav aria-label="On This Page">`. */
function getTocNavs(html: string): Array<string> {
  return Array.from(
    html.matchAll(
      new RegExp(
        `<nav\\b[^>]*aria-label="${ON_THIS_PAGE}"[^>]*>[\\s\\S]*?<\\/nav>`,
        "g",
      ),
    ),
    (match) => match[0],
  );
}

/** Returns every `<button>` inside a page navigation nav. */
function getSectionPickerButtons(html: string): Array<string> {
  return getTocNavs(html).flatMap((nav) =>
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
        button.includes(ON_THIS_PAGE),
    );

    expect(trigger).toBeDefined();
  });

  it("renders the On This Page list with its links and no aria-current on /data-table/toolbar", async () => {
    const html = await renderPage("/data-table/toolbar");
    const tocList = getTocNavs(html).find((nav) =>
      new RegExp(`<p\\b[^>]*>${ON_THIS_PAGE}<\\/p>`).test(nav),
    );

    expect(tocList).toBeDefined();
    if (tocList == null) return;

    const links = getLinks(tocList);
    const expectedExampleLinks = toolbarDoc.examples.map(({ file, title }) => ({
      href: `#${file}`,
      text: expectedTitle(title),
    }));

    expect(links.length).toBeGreaterThan(expectedExampleLinks.length);
    expect(links).toEqual(expect.arrayContaining(expectedExampleLinks));
    expect(links).toContainEqual({ href: "#api-Toolbar", text: "Toolbar" });

    const linkTags = Array.from(
      tocList.matchAll(/<a\b[^>]*>/g),
      (match) => match[0],
    );
    expect(linkTags).toHaveLength(links.length);
    expect(linkTags.filter((tag) => tag.includes("aria-current"))).toEqual([]);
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

    expect(buttonDoc.examples.length).toBeGreaterThan(0);
    for (const { file, title, text } of buttonDoc.examples) {
      const section = getSectionById(html, file);
      expect(section).not.toBeNull();
      if (section == null) continue;

      // The grey box stands where the example loads, and the HTML holds no code of it.
      expect(section).toContain("--phone-height:");
      expect(section).not.toContain("<figure");

      const heading = section.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
      expect(heading?.[1]?.replace(/<[^>]+>/g, "")).toBe(expectedTitle(title));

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
  it.each([
    "/components",
    "/data-table",
    "/data-table/sorting",
    "/data-table/agent-guide",
    "/guides/installation",
    "/guides/theme",
    "/no-such-page",
    "/data-table/no/such/page",
  ])(
    "holds no main nav, no link to a part of the site and no mark of the open part on %s",
    async (path) => {
      const appBar = getAppBar(await renderPage(path));

      expect(appBar).not.toBeNull();
      if (appBar == null) return;

      expect(getMainNav(appBar)).toBeNull();
      const texts = getLinks(appBar).map(({ text }) => text);
      expect(texts).not.toContain("Guides");
      expect(texts).not.toContain("Components");
      expect(texts).not.toContain("Data Table");
      expect(appBar).not.toContain('aria-current="true"');
    },
  );

  it.each(["/", "/components", "/data-table"])(
    "renders no dropdown in the header on %s",
    async (path) => {
      const appBar = getAppBar(await renderPage(path));

      expect(appBar).not.toBeNull();
      if (appBar == null) return;

      expect(appBar).not.toContain("aria-haspopup");
      expect(appBar).not.toContain("<select");
      expect(appBar).not.toContain("choose a package");
      expect(getMainNav(appBar)).toBeNull();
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
  it("holds the guides, the components overview and the open data table pages on a data table page", async () => {
    const html = await renderPage("/data-table/sorting");
    const links = getMenuLinks(html);

    expect(getMenus(html)).toHaveLength(1);
    expect(links).toEqual(
      expect.arrayContaining([
        "/guides/installation",
        "/components",
        "/data-table",
        "/data-table/sorting",
      ]),
    );
    expect(links).not.toContain("/components/button");
    expect(links).not.toContain("/data-table/start");
    expect(links).not.toContain("/data-table/parts");
    expect(links).not.toContain("/data-table/look");
    expect(links).not.toContain("/data-table/agent-guide");

    const partsLinks = getMenuLinks(await renderPage("/data-table/parts"));
    const partsIndex = partsLinks.indexOf("/data-table/parts");
    const toolbarIndex = partsLinks.indexOf("/data-table/toolbar");
    const replacePartsIndex = partsLinks.indexOf("/data-table/replace-parts");
    expect(partsIndex).toBeGreaterThan(-1);
    expect(partsIndex).toBeLessThan(toolbarIndex);
    expect(toolbarIndex).toBeLessThan(replacePartsIndex);
  });

  it("names the link to each overview Overview", async () => {
    const menu = getMenus(await renderPage("/data-table/sorting"))[0];

    expect(menu).toBeDefined();
    if (menu == null) return;

    const links = getLinks(menu);
    expect(links).toContainEqual({ href: "/components", text: "Overview" });
    expect(links).toContainEqual({ href: "/data-table", text: "Overview" });
  });

  it("orders the categories, sections and groups in the menu of a data table page", async () => {
    const menu = getMenus(await renderPage("/data-table/sorting"))[0];

    expect(menu).toBeDefined();
    if (menu == null) return;

    const labels = getMenuLabels(menu);
    const featureGroups =
      DATA_TABLE_SECTIONS.find(({ title }) => title === "Features")?.groups ??
      [];

    expect(labels.filter(({ tag }) => tag === "p")).toEqual([]);

    expect(labels).toEqual([
      { tag: "button", text: "Guides" },
      { tag: "button", text: "Components" },
      ...GROUPS.map((text) => ({
        tag: "button" as const,
        text: expectedTitle(text),
      })),
      { tag: "button", text: "Data Table" },
      { tag: "button", text: "Start" },
      { tag: "button", text: "Features" },
      ...featureGroups.map((text) => ({
        tag: "button" as const,
        text: expectedTitle(text),
      })),
      { tag: "button", text: "Components" },
      { tag: "button", text: "Customization" },
    ]);
  });

  it.each([
    {
      path: "/components/button",
      openTitles: ["Guides", "Components", "Inputs"],
      openKeys: ["guides", "components", "components:Inputs"],
    },
    {
      path: "/data-table/sorting",
      openTitles: [
        "Guides",
        "Components",
        "Data Table",
        "Features",
        "Sort, Filter and Page",
      ],
      openKeys: [
        "guides",
        "components",
        "data-table",
        "data-table:Features",
        "data-table:Features:Sort, filter and page",
      ],
    },
    {
      path: "/data-table/look",
      openTitles: ["Guides", "Components", "Data Table", "Customization"],
      openKeys: [
        "guides",
        "components",
        "data-table",
        "data-table:Customization",
      ],
    },
    {
      path: "/data-table",
      openTitles: ["Guides", "Components", "Data Table"],
      openKeys: ["guides", "components", "data-table"],
    },
  ])(
    "opens only the titles above $path and keeps every other title closed",
    async ({ path, openTitles, openKeys }) => {
      const html = await renderPage(path);
      const menu = getMenus(html)[0];

      expect(menu).toBeDefined();
      if (menu == null) return;

      const buttons = getButtons(menu);
      const expanded = buttons
        .filter(({ openTag }) => openTag.includes('aria-expanded="true"'))
        .map(({ text }) => text);
      const collapsed = buttons
        .filter(({ openTag }) => openTag.includes('aria-expanded="false"'))
        .map(({ text }) => text);

      const expected = getVisibleMenuState(new Set(openKeys));

      expect(expected.expanded).toEqual(openTitles);
      expect(expanded).toEqual(openTitles);
      expect(collapsed).toEqual(expected.collapsed);
      expect(expanded.length + collapsed.length).toBe(buttons.length);

      const links = getMenuLinks(html);
      expect(links).toEqual(expected.visiblePaths);
      const linkSet = new Set(links);
      for (const hiddenPath of expected.hiddenPaths) {
        expect(linkSet.has(hiddenPath)).toBe(false);
      }
    },
  );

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
        ({ text }) => text === "Data Table",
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
      ({ text }) => text === "Data Table",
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

/** Renders one address and parses the content of its `<body>`. */
async function renderBody(path: string) {
  const html = await renderPage(path);
  const { body } = new Window().document;
  body.innerHTML = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/)?.[1] ?? "";
  return body;
}

/** Returns the ids that the "Components" column of the home footer links to, in its order. */
async function getFooterGroupIds(): Promise<Array<string>> {
  const body = await renderBody("/");
  const column = Array.from(body.querySelectorAll("footer nav")).find((nav) => {
    const titleId = nav.getAttribute("aria-labelledby");
    const title = body.querySelector(`[id="${titleId}"]`);
    return title?.textContent.trim() === "Components";
  });
  return Array.from(
    column?.querySelectorAll('a[href^="/components#"]') ?? [],
    (link) => link.getAttribute("href")?.slice("/components#".length) ?? "",
  );
}

describe("the list of every page", () => {
  it("is not on the home page, which holds What You Get and Start in Three Steps", async () => {
    const home = getMain(await renderPage("/"));

    expect(home).toContain("What You Get</h2>");
    expect(home).toContain("Start in Three Steps</h2>");
    expect(home).not.toContain("Every Component</h2>");
  });

  it("is not on /components, which has one h1 Components", async () => {
    const body = await renderBody("/components");

    expect(
      Array.from(body.querySelectorAll("h1"), (heading) =>
        heading.textContent.trim(),
      ),
    ).toEqual(["Components"]);
    expect(body.textContent).not.toContain("Every Component");
  });
});

describe("the overview of the components", () => {
  it("has a section with an h2 for each group of the home footer, in that order", async () => {
    const groupIds = await getFooterGroupIds();
    const body = await renderBody("/components");
    const headings = Array.from(body.querySelectorAll("article h2"));
    const sections = headings.map((heading) => heading.closest("section"));

    expect(groupIds).toHaveLength(8);
    expect(headings.map((heading) => heading.getAttribute("id"))).toEqual(
      groupIds,
    );
    expect(sections).not.toContain(null);
    expect(new Set(sections).size).toBe(8);
  });

  it("links each of the 90 component pages once, in the section of its group", async () => {
    const body = await renderBody("/components");
    const selector = 'a[href^="/components/"]';

    const hrefs = Array.from(
      body.querySelectorAll(`article ${selector}`),
      (link) => link.getAttribute("href"),
    );
    expect(hrefs).toHaveLength(90);
    expect(new Set(hrefs).size).toBe(90);

    const hrefsBySection = Array.from(
      body.querySelectorAll("article h2"),
      (heading) =>
        Array.from(
          heading.closest("section")?.querySelectorAll(selector) ?? [],
          (link) => link.getAttribute("href"),
        ).sort(),
    );
    // `GROUPS` is in the order of the menu.
    expect(hrefsBySection).toEqual(
      GROUPS.map((group) =>
        COMPONENT_DOCS.filter((doc) => doc.group === group)
          .map(({ slug }) => `/components/${slug}`)
          .sort(),
      ),
    );
  });

  it("lists no data table page", async () => {
    const body = await renderBody("/components");
    const article = body.querySelector("article");

    expect(article).not.toBeNull();
    expect(article?.querySelectorAll('a[href^="/data-table/"]')).toHaveLength(
      0,
    );
  });

  it("has a page navigation beside the article with one link to each group", async () => {
    const groupIds = await getFooterGroupIds();
    const body = await renderBody("/components");
    // The section picker of a narrow screen has the same name, but no title in a `p`.
    const navs = Array.from(
      body.querySelectorAll(`nav[aria-label="${ON_THIS_PAGE}"]`),
    ).filter(
      (nav) => nav.querySelector("p")?.textContent.trim() === ON_THIS_PAGE,
    );

    expect(groupIds).toHaveLength(8);
    expect(navs).toHaveLength(1);
    const article = body.querySelector("article");
    const [nav] = navs;
    if (article == null || nav == null) {
      throw new Error("The page has no article or no page navigation");
    }
    expect(article.contains(nav)).toBe(false);
    expect(
      Array.from(nav.querySelectorAll("a"), (link) =>
        link.getAttribute("href"),
      ).sort(),
    ).toEqual(groupIds.map((id) => `#${id}`).sort());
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

  it("uses the Every Page heading and lists the four sections with group headings only under Features", async () => {
    const main = getMain(await renderPage("/data-table"));
    const featureGroups =
      DATA_TABLE_SECTIONS.find(({ title }) => title === "Features")?.groups ??
      [];

    expect(getHeadings(main)).toEqual([
      { level: 1, text: "Data Table" },
      { level: 2, text: "Every Page" },
      { level: 3, text: "Start" },
      { level: 3, text: "Features" },
      ...featureGroups.map((text) => ({ level: 4, text: expectedTitle(text) })),
      { level: 3, text: "Components" },
      { level: 3, text: "Customization" },
      { level: 2, text: "Install" },
    ]);
  });
});

const DATA_TABLE_DOC_FILES = import.meta.glob<DataTableDoc>(
  "../content/data-table/*.ts",
  { eager: true, import: "default" },
);

describe("the data table sections", () => {
  it("holds each name of DATA_TABLE_GROUPS once in DATA_TABLE_SECTIONS, in the same order", () => {
    const sectionGroups = DATA_TABLE_SECTIONS.flatMap(({ groups }) => groups);

    expect(DATA_TABLE_SECTIONS.map(({ title }) => title)).toEqual([
      "Start",
      "Features",
      "Components",
      "Customization",
    ]);
    expect(sectionGroups).toEqual([...DATA_TABLE_GROUPS]);
    expect(new Set(sectionGroups).size).toBe(DATA_TABLE_GROUPS.length);
  });

  it("places every data table doc in exactly one section", () => {
    const allDocs = Object.values(DATA_TABLE_DOC_FILES);

    expect(allDocs.length).toBeGreaterThan(0);

    for (const doc of allDocs) {
      const matchingSections = DATA_TABLE_PAGES_BY_SECTION.filter(
        ({ groups }) =>
          groups.some(({ docs }) => docs.some(({ slug }) => slug === doc.slug)),
      );
      const totalOccurrences = DATA_TABLE_PAGES_BY_SECTION.flatMap(
        ({ groups }) => groups.flatMap(({ docs }) => docs),
      ).filter(({ slug }) => slug === doc.slug).length;

      expect(matchingSections).toHaveLength(1);
      expect(totalOccurrences).toBe(1);
    }

    expect(DATA_TABLE_DOCS).toHaveLength(allDocs.length);

    const componentsSection = DATA_TABLE_PAGES_BY_SECTION.find(
      ({ title }) => title === "Components",
    );
    const componentSlugs =
      componentsSection?.groups.flatMap(({ docs }) =>
        docs.map(({ slug }) => slug),
      ) ?? [];
    expect(componentSlugs).toEqual(["parts", "toolbar", "replace-parts"]);

    const customizationSection = DATA_TABLE_PAGES_BY_SECTION.find(
      ({ title }) => title === "Customization",
    );
    const customizationSlugs =
      customizationSection?.groups.flatMap(({ docs }) =>
        docs.map(({ slug }) => slug),
      ) ?? [];
    expect(customizationSlugs).toContain("look");
    const textsIndex = customizationSlugs.indexOf("texts");
    const overlaysIndex = customizationSlugs.indexOf("overlays");
    expect(textsIndex).toBeGreaterThanOrEqual(0);
    expect(overlaysIndex).toBe(textsIndex + 1);
  });
});

describe("the data table look page", () => {
  it("renders the striped rows example section with its title and description", async () => {
    const html = await renderPage("/data-table/look");
    const section = getSectionById(html, "StripedRows");

    expect(section).not.toBeNull();
    if (section == null) return;

    const heading = section.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
    expect(heading?.[1]?.replace(/<[^>]+>/g, "")).toBe("Striped Rows");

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

describe("the data table overlays page", () => {
  it("renders the four example headings and names TableMessage in the API section", async () => {
    const html = await renderPage("/data-table/overlays");

    expect(overlaysDoc.examples).toHaveLength(4);
    for (const { file, title } of overlaysDoc.examples) {
      const section = getSectionById(html, file);
      expect(section).not.toBeNull();
      if (section == null) continue;

      const heading = section.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
      expect(heading?.[1]?.replace(/<[^>]+>/g, "")).toBe(expectedTitle(title));
    }

    const apiSection = getSectionById(html, "api-TableMessage");
    expect(apiSection).not.toBeNull();
    if (apiSection == null) return;

    const apiHeading = apiSection.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/);
    expect(apiHeading?.[1]?.replace(/<[^>]+>/g, "")).toBe("TableMessage");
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
  it("shows npx skills add romardoinog/harmos-ui", async () => {
    // The next heading follows the code block, so a line break keeps the two texts apart.
    const plainText = getMain(await renderPage("/"))
      .replace(/<\/pre>/g, "\n")
      .replace(/<[^>]+>/g, "");

    expect(plainText).toMatch(/npx skills add romardoinog\/harmos-ui(?![\w-])/);
  });
});

describe("the usage guide", () => {
  it("names both icon sets in /guides/usage", async () => {
    const plainText = getMain(await renderPage("/guides/usage")).replace(
      /<[^>]+>/g,
      "",
    );

    expect(plainText).toContain("Generative Icons");
    expect(plainText).toContain("Lucide");
  });
});
