import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

const TAGLINE = "Less clutter, more control";

const INSTALL_COMMAND = "bun add @romardoinog/harmos-ui";

/** The text of the first button of the hero. */
const HERO_BUTTON = "Install HARMOS UI";

/** The text of the second button of the hero. */
const SECOND_HERO_BUTTON = "See the components";

/** The start of the line under the command, which counts the parts of the package. */
const COUNT_LINE_START = "90 components";

/** The `h2` titles of the sections below the showcase, from the top of the page. */
const SECTION_TITLES = [
  "What You Get",
  "One Place for the Look",
  "Data Table",
  "Ready for AI Agents",
  "Start in Three Steps",
];

/** Renders the home page and returns its `<main>` with every element inside, in document order. */
const renderHome = async () => {
  const html = await renderPage("/");
  const { body } = new Window().document;
  body.innerHTML = html.match(/<main\b[^>]*>[\s\S]*<\/main>/)?.[0] ?? "";
  const main = body.querySelector("main");
  if (main == null) {
    throw new Error("The home page has no main.");
  }
  return { main, elements: Array.from(main.querySelectorAll("*")) };
};

describe("the home page", () => {
  it("shows the count of the components", async () => {
    const { main } = await renderHome();

    expect(main.textContent).toContain("90 components");
  });

  it("shows the tagline above the h1", async () => {
    const { elements } = await renderHome();

    const tagline = elements.findIndex(
      (element) => element.textContent.trim() === TAGLINE,
    );
    const title = elements.findIndex((element) => element.tagName === "H1");

    expect(tagline).toBeGreaterThanOrEqual(0);
    expect(tagline).toBeLessThan(title);
  });

  it("shows the hero as the tagline, the h1, both buttons, the install command and the count line", async () => {
    const { elements } = await renderHome();

    // The command also stands in a step further down, so each position is the first match on the page.
    const parts = [
      {
        name: "tagline",
        position: elements.findIndex(
          (element) => element.textContent.trim() === TAGLINE,
        ),
      },
      {
        name: "h1",
        position: elements.findIndex((element) => element.tagName === "H1"),
      },
      {
        name: HERO_BUTTON,
        position: elements.findIndex(
          (element) =>
            element.tagName === "A" && element.textContent === HERO_BUTTON,
        ),
      },
      {
        name: SECOND_HERO_BUTTON,
        position: elements.findIndex(
          (element) =>
            element.tagName === "A" &&
            element.textContent === SECOND_HERO_BUTTON,
        ),
      },
      {
        name: "install command",
        position: elements.findIndex(
          (element) =>
            element.tagName === "CODE" &&
            element.textContent === INSTALL_COMMAND,
        ),
      },
      {
        name: "count line",
        position: elements.findIndex((element) =>
          element.textContent.startsWith(COUNT_LINE_START),
        ),
      },
    ];
    const missing = parts.filter(({ position }) => position < 0);
    const order = [...parts]
      .sort((first, second) => first.position - second.position)
      .map(({ name }) => name);

    expect(missing).toEqual([]);
    expect(order).toEqual([
      "tagline",
      "h1",
      HERO_BUTTON,
      SECOND_HERO_BUTTON,
      "install command",
      "count line",
    ]);
  });

  it("keeps the section titles in their order under one h1", async () => {
    const { elements } = await renderHome();

    const titles = elements
      .filter((element) => element.tagName === "H2")
      .map((element) => element.textContent)
      .filter((title) => SECTION_TITLES.includes(title));
    const mainTitles = elements.filter((element) => element.tagName === "H1");

    expect(titles).toEqual(SECTION_TITLES);
    expect(mainTitles).toHaveLength(1);
  });
});
