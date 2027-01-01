import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import buttonDoc from "../content/components/button";
import { renderPage } from "./renderPage";

/**
 * Renders one address and parses the body of the page. The tests stay in the `node` environment,
 * so the page renders as in the build, and this window only reads the HTML.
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

/**
 * Returns the links of the list "On This Page" at the side. The picker is closed in this HTML,
 * so it has no links.
 */
const getTocLinks = async (path: string) => {
  const body = await renderBody(path);
  const links = Array.from(
    body.querySelectorAll('nav[aria-label="On This Page"] a'),
  );
  expect(links.length).toBeGreaterThan(0);
  return links;
};

type TocLink = Awaited<ReturnType<typeof getTocLinks>>[number];

/** The logical start padding classes of an entry, on its link and on its list item. */
const getPaddingClasses = (link: TocLink) => {
  return [link, link.closest("li")]
    .flatMap((element) => element?.getAttribute("class")?.split(/\s+/) ?? [])
    .filter((name) => name.startsWith("ps-"));
};

/** The padding classes that `link` has and `base` does not have. */
const getIndent = (link: TocLink, base: TocLink) => {
  const baseClasses = getPaddingClasses(base);
  return getPaddingClasses(link).filter((name) => !baseClasses.includes(name));
};

const findLink = (links: ReadonlyArray<TocLink>, href: string) => {
  const link = links.find((item) => item.getAttribute("href") === href);
  if (link == null) throw new Error(`The list has no link to ${href}.`);
  return link;
};

const getFirstExample = () => {
  const example = buttonDoc.examples[0];
  if (example == null) throw new Error("The button page has no example.");
  return example;
};

describe("the API Reference heading of /components/button", () => {
  it("is an h2 with the id api and the text API Reference", async () => {
    const body = await renderBody("/components/button");
    const heading = body.querySelector('h2[id="api"]');

    expect(heading).not.toBeNull();
    expect(heading?.textContent).toBe("API Reference");
  });

  it("has a link control with the name Copy the link to API Reference", async () => {
    const body = await renderBody("/components/button");
    const control = Array.from(body.querySelectorAll('a[href="#api"]')).find(
      (link) => link.closest("nav") == null,
    );

    expect(control).toBeDefined();
    expect(control?.getAttribute("aria-label")).toBe(
      "Copy the link to API Reference",
    );
  });
});

describe("the list On This Page of a page with an API", () => {
  it("has API Reference to #api, directly followed by Button to #api-Button", async () => {
    const links = await getTocLinks("/components/button");
    const entries = links.map((link) => ({
      href: link.getAttribute("href"),
      text: link.textContent,
    }));
    const index = entries.findIndex(({ href }) => href === "#api");

    expect(entries.slice(index, index + 2)).toEqual([
      { href: "#api", text: "API Reference" },
      { href: "#api-Button", text: "Button" },
    ]);
  });

  it("indents the entry Button and not the first example", async () => {
    const links = await getTocLinks("/components/button");
    const example = findLink(links, `#${getFirstExample().file}`);
    const button = findLink(links, "#api-Button");

    expect(getIndent(button, example)).not.toEqual([]);
  });

  it("does not indent the entry API Reference", async () => {
    const links = await getTocLinks("/components/button");
    const example = findLink(links, `#${getFirstExample().file}`);
    const reference = findLink(links, "#api");

    expect(getIndent(reference, example)).toEqual([]);
  });

  it("indents the entry of a table on /data-table/sorting and not the first entry", async () => {
    const links = await getTocLinks("/data-table/sorting");
    const first = links[0];
    const table = findLink(links, "#api-props");
    if (first == null) throw new Error("The list has no first link.");

    expect(getIndent(table, first)).not.toEqual([]);
  });

  it("indents the entry of the hook of /components/use-media-query, after API Reference", async () => {
    const links = await getTocLinks("/components/use-media-query");
    const hrefs = links.map((link) => link.getAttribute("href"));
    const reference = findLink(links, "#api");
    const hook = findLink(links, "#api-useMediaQuery");

    expect(reference.textContent).toBe("API Reference");
    expect(hrefs.indexOf("#api-useMediaQuery")).toBeGreaterThan(
      hrefs.indexOf("#api"),
    );
    expect(getIndent(hook, reference)).not.toEqual([]);
  });

  it("names the entry of /data-table/toolbar Toolbar, without the suffix API", async () => {
    const links = await getTocLinks("/data-table/toolbar");

    expect(findLink(links, "#api-Toolbar").textContent).toBe("Toolbar");
    expect(links.map((link) => link.textContent)).not.toContain("Toolbar API");
  });
});

describe("the list On This Page of a page with no API", () => {
  it("has no link to #api on /guides/installation", async () => {
    const links = await getTocLinks("/guides/installation");

    expect(links.map((link) => link.getAttribute("href"))).not.toContain(
      "#api",
    );
  });
});
