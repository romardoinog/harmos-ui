import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

/**
 * Renders one address and parses the `<article>` of the page. The tests stay in the `node`
 * environment, so the page renders as in the build, and this window only reads the HTML.
 */
const renderArticle = async (path: string) => {
  const html = await renderPage(path);
  const content = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/)?.[1];
  if (content == null) {
    throw new Error(`The page ${path} has no body.`);
  }
  const { body } = new Window().document;
  body.innerHTML = content;
  const article = body.querySelector("article");
  if (article == null) {
    throw new Error(`The page ${path} has no article.`);
  }
  return article;
};

type Article = Awaited<ReturnType<typeof renderArticle>>;

/** The links to one section. The lists "On this page" are `nav` elements, so they do not count. */
const countControls = (article: Article, id: string) =>
  Array.from(article.querySelectorAll(`a[href="#${id}"]`)).filter(
    (link) => link.closest("nav") == null,
  ).length;

/** Compares all ids at once, so a failure names each id with a wrong number of controls. */
const expectOneControlEach = (article: Article, ids: ReadonlyArray<string>) => {
  expect(ids.length).toBeGreaterThan(0);
  expect(
    Object.fromEntries(ids.map((id) => [id, countControls(article, id)])),
  ).toEqual(Object.fromEntries(ids.map((id) => [id, 1])));
};

describe("the link control of each section", () => {
  it.each(["api", "api-Button", "api-Button-variant"])(
    "is on /components/button once for #%s",
    async (id) => {
      const article = await renderArticle("/components/button");

      expect(article.querySelector(`[id="${id}"]`)).not.toBeNull();
      expect(countControls(article, id)).toBe(1);
    },
  );

  it("is once on the title of each example of /components/button", async () => {
    const article = await renderArticle("/components/button");
    // The title of an example is an `h2`. The sections of the API have an `h3`.
    const ids = Array.from(article.querySelectorAll("section[id]"))
      .filter((section) => section.querySelector("h2") != null)
      .map((section) => section.id);

    expectOneControlEach(article, ids);
  });

  it("is once on each heading of the guide /guides/installation", async () => {
    const article = await renderArticle("/guides/installation");
    const ids = Array.from(article.querySelectorAll("h2[id], h3[id]")).map(
      (heading) => heading.id,
    );

    expectOneControlEach(article, ids);
  });

  it("is once on the API heading of the data table page /data-table/search", async () => {
    const article = await renderArticle("/data-table/search");

    expect(article.querySelector('[id="api"]')).not.toBeNull();
    expect(countControls(article, "api")).toBe(1);
  });

  it("is once on the heading of each API table of /data-table/sorting", async () => {
    const article = await renderArticle("/data-table/sorting");
    // The title of an example is an `h2`. The sections of the API have an `h3`.
    const ids = Array.from(article.querySelectorAll("section[id]"))
      .filter((section) => section.querySelector("h3") != null)
      .map((section) => section.id);

    expect(ids).toContain("api-props");
    expectOneControlEach(article, ids);
  });

  it("is once on the heading of the hook of /components/use-media-query", async () => {
    const article = await renderArticle("/components/use-media-query");
    const section = article.querySelector('[id="api-useMediaQuery"]');
    const heading = section?.querySelector("h3");

    expect(heading).not.toBeNull();
    expect(heading?.querySelector("a")).toBeNull();
    expect(countControls(article, "api-useMediaQuery")).toBe(1);
  });

  it("has the name of the prop on the row of variant on /components/button", async () => {
    const article = await renderArticle("/components/button");
    const control = article.querySelector('a[href="#api-Button-variant"]');

    expect(control?.getAttribute("aria-label")).toBe(
      "Copy the link to variant",
    );
  });

  it("stands outside the heading of the Button API section, which keeps its name", async () => {
    const article = await renderArticle("/components/button");
    const section = article.querySelector('[id="api-Button"]');
    const heading = section?.querySelector("h3");
    const control = section?.querySelector('a[href="#api-Button"]');

    expect(
      control?.getAttribute("aria-label") ?? control?.textContent.trim(),
    ).toBe("Copy the link to Button");
    expect(heading?.textContent).toBe("Button");
    expect(heading?.querySelector("a")).toBeNull();
  });
});
