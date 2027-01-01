import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { NAV_CATEGORIES } from "../content/navCategories";
import { renderPage } from "./renderPage";

const YEAR = new Date().getFullYear();
const HOME_COPYRIGHT = `© ${YEAR} HARMOS UI. All rights reserved.`;
const PAGE_COPYRIGHT = `© ${YEAR}. All rights reserved.`;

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

/** The body of a page and its one footer. */
const renderFooter = async (path: string) => {
  const body = await renderBody(path);
  const footers = Array.from(body.querySelectorAll("footer"));
  const [footer] = footers;
  if (footers.length !== 1 || footer == null) {
    throw new Error(`The page ${path} has ${footers.length} footers.`);
  }
  return { body, footer };
};

/** The `nav` columns of the footer of the home page, each with the title that names it. */
const renderColumns = async () => {
  const { body, footer } = await renderFooter("/");
  return Array.from(footer.querySelectorAll("nav"), (nav) => {
    const id = nav.getAttribute("aria-labelledby");
    const title = id == null ? null : body.querySelector(`[id="${id}"]`);
    return {
      name: title?.textContent.trim() ?? null,
      tag: title?.tagName ?? null,
      hrefs: Array.from(nav.querySelectorAll("a"), (link) =>
        link.getAttribute("href"),
      ),
      firstText: nav.querySelector("a")?.textContent.trim() ?? null,
    };
  });
};

const getColumnHrefs = async (name: string) => {
  const columns = await renderColumns();
  const column = columns.find((entry) => entry.name === name);
  expect(column, `the column "${name}" of the footer`).toBeDefined();
  return column?.hrefs ?? [];
};

describe("the footer of the home page", () => {
  it("shows the tagline, the copyright line with the year of the build and the author, outside main", async () => {
    const { footer } = await renderFooter("/");

    expect(footer.textContent).toContain("Less clutter, more control");
    expect(footer.textContent).toContain(HOME_COPYRIGHT);
    expect(footer.textContent).toContain("Romar George Doinog");
    expect(footer.closest('main, [id="content"]')).toBeNull();
  });

  it.each([
    {
      name: "GitHub",
      href: "https://github.com/romardoinog/harmos-ui",
      label: "Open harmos-ui on GitHub",
    },
    {
      name: "LinkedIn",
      href: "https://www.linkedin.com/in/romar-doinog/",
      label: "Open the LinkedIn profile of Romar George Doinog",
    },
  ])("has a named icon link to $name", async ({ href, label }) => {
    const { footer } = await renderFooter("/");

    const links = Array.from(footer.querySelectorAll(`a[href="${href}"]`));

    expect(
      links.map((link) => ({
        label: link.getAttribute("aria-label"),
        text: link.textContent,
        icons: link.querySelectorAll('svg[aria-hidden="true"]').length,
      })),
    ).toEqual([{ label, text: "", icons: 1 }]);
  });

  it("has the three columns Guides, Components and Data Table, each named by its h2", async () => {
    const columns = await renderColumns();

    expect(columns.map(({ name, tag }) => ({ name, tag }))).toEqual([
      { name: "Guides", tag: "H2" },
      { name: "Components", tag: "H2" },
      { name: "Data Table", tag: "H2" },
    ]);
  });

  it.each([
    { name: "Components", href: "/components" },
    { name: "Data Table", href: "/data-table" },
  ])(
    "starts the $name column with a link Overview to $href",
    async ({ name, href }) => {
      const columns = await renderColumns();
      const column = columns.find((entry) => entry.name === name);

      expect({
        text: column?.firstText,
        href: column?.hrefs[0],
      }).toEqual({ text: "Overview", href });
    },
  );

  it("links every guide page in the Guides column", async () => {
    const guides = NAV_CATEGORIES.find(({ key }) => key === "guides");
    const paths = guides?.pages.map(({ path }) => path) ?? [];

    const hrefs = await getColumnHrefs("Guides");

    expect(paths.length).toBeGreaterThan(0);
    expect([...hrefs].sort()).toEqual([...paths].sort());
  });

  it("links the overview and then each group in the Components column", async () => {
    const hrefs = await getColumnHrefs("Components");

    // The order is the one of `COMPONENT_PAGES_BY_GROUP`.
    expect(hrefs).toEqual([
      "/components",
      "/components#inputs",
      "/components#data-display",
      "/components#feedback",
      "/components#surfaces",
      "/components#navigation",
      "/components#layout",
      "/components#chat",
      "/components#utilities",
    ]);
  });

  it("links the overview and then each section in the Data Table column", async () => {
    const hrefs = await getColumnHrefs("Data Table");

    // The order is the one of the sidebar.
    expect(hrefs).toEqual([
      "/data-table",
      "/data-table#start",
      "/data-table#features",
      "/data-table#components",
      "/data-table#customization",
    ]);
  });
});

describe("the targets of the directory links of the footer", () => {
  it.each([
    { path: "/components", column: "Components", count: 8 },
    { path: "/data-table", column: "Data Table", count: 4 },
  ])(
    "has one element on $path for each section link of the $column column, and no repeated id",
    async ({ path, column, count }) => {
      const hrefs = await getColumnHrefs(column);
      const targets = hrefs.flatMap((href) =>
        href?.startsWith(`${path}#`) === true
          ? [href.slice(path.length + 1)]
          : [],
      );

      const body = await renderBody(path);
      const ids = Array.from(body.querySelectorAll("[id]"), (element) =>
        element.getAttribute("id"),
      );

      expect(targets).toHaveLength(count);
      expect(targets.filter((target) => !ids.includes(target))).toEqual([]);
      expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    },
  );
});

describe("the version line", () => {
  it.each([
    "/",
    "/components/button",
    "/guides/installation",
    "/data-table/search",
    "/no-such-page",
  ])("is absent from %s", async (path) => {
    const body = await renderBody(path);

    const lines = Array.from(body.querySelectorAll("*"), (element) =>
      element.textContent.trim(),
    ).filter((text) => text.startsWith("HARMOS UI 0."));

    expect(body.querySelector("h1")).not.toBeNull();
    expect(lines).toEqual([]);
  });
});

describe("the footer of a page with the sidebar", () => {
  it.each([
    "/components",
    "/components/button",
    "/data-table",
    "/data-table/search",
    "/guides/installation",
  ])(
    "is the simple footer, once, after main and without a nav: %s",
    async (path) => {
      const { body, footer } = await renderFooter(path);

      expect(footer.textContent).toContain("HARMOS UI");
      expect(footer.textContent).toContain(PAGE_COPYRIGHT);
      expect(footer.querySelectorAll("nav")).toHaveLength(0);
      // Inside one of these elements, a `footer` is not the `contentinfo` landmark.
      expect(
        footer.closest('main, article, aside, nav, section, [id="content"]'),
      ).toBeNull();
      const elements = Array.from(body.querySelectorAll("main, footer"));
      expect(elements.map(({ tagName }) => tagName)).toEqual([
        "MAIN",
        "FOOTER",
      ]);
    },
  );
});

describe("the footer of the page for an unknown address", () => {
  // An address without a route shows the page outside the frame of the docs pages. A wrong slug
  // shows it inside that frame, which has the footer already.
  it.each([
    "/no-such-page",
    "/data-table/no/such/page",
    "/components/no-such-page",
    "/guides/no-such-page",
    "/data-table/no-such-page",
  ])(
    "is the simple footer, once, outside the skip target: %s",
    async (path) => {
      const { body, footer } = await renderFooter(path);

      expect(body.querySelector("h1")?.textContent).toBe(
        "This page does not exist",
      );
      expect(footer.textContent).toContain(PAGE_COPYRIGHT);
      expect(footer.closest('[id="content"]')).toBeNull();
    },
  );

  it.each(["/no-such-page", "/components/no-such-page"])(
    "shows the brand in a contentinfo landmark: %s",
    async (path) => {
      const { footer } = await renderFooter(path);

      expect(footer.textContent).toContain("HARMOS UI");
      // Inside one of these elements, a `footer` is not the `contentinfo` landmark.
      expect(
        footer.closest('main, article, aside, nav, section, [id="content"]'),
      ).toBeNull();
    },
  );
});
