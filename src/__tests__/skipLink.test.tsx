import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

/** The home page, a guide, a component page, a data table page and an address without a route. */
const ADDRESSES = [
  "/",
  "/guides/installation",
  "/components/button",
  "/data-table/start",
  "/no-such-page",
];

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

describe("the skip link", () => {
  it.each(ADDRESSES)(
    "is the first link or button of the page and points at #content: %s",
    async (path) => {
      const body = await renderBody(path);

      // `querySelectorAll("*")` keeps the order of the document.
      const first = Array.from(body.querySelectorAll("*")).find(
        ({ tagName }) => tagName === "A" || tagName === "BUTTON",
      );

      expect(first).toBeDefined();
      if (first == null) return;
      expect({
        tag: first.tagName,
        href: first.getAttribute("href"),
        text: first.textContent,
      }).toEqual({ tag: "A", href: "#content", text: "Skip to content" });
    },
  );

  it.each(ADDRESSES)(
    "has one target that takes focus and holds the h1 of the page: %s",
    async (path) => {
      const body = await renderBody(path);

      const targets = Array.from(body.querySelectorAll('[id="content"]'));

      expect(targets).toHaveLength(1);
      const target = targets[0];
      if (target == null) return;
      expect(target.getAttribute("tabindex")).toBe("-1");
      expect(body.querySelectorAll("h1").length).toBe(1);
      expect(target.querySelectorAll("h1").length).toBe(1);
    },
  );

  it("leads past the menu of a docs page, which stands outside the target", async () => {
    const body = await renderBody("/components/button");

    const menus = Array.from(body.querySelectorAll('nav[aria-label="Pages"]'));
    const target = body.querySelector('[id="content"]');

    expect(menus).toHaveLength(1);
    expect(target).not.toBeNull();
    if (target == null) return;
    expect(target.querySelectorAll('nav[aria-label="Pages"]').length).toBe(0);
  });
});
