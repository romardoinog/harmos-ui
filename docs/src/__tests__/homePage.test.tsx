import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

const TAGLINE = "Less clutter, more control";

const INSTALL_COMMAND = "bun add @romardoinog/harmos-ui";

/** The text of the first link of the hero. */
const COMPONENTS_LINK = "See the components";

/** The text of the second link of the hero. */
const START_LINK = "Get started";

/** The link that the hero no longer holds. */
const OLD_INSTALL_LINK = "Install HARMOS UI";

/** The start of the old line of the hero, which counted the parts of the package. */
const COUNT_LINE_START = "90 components";

/** The `h2` titles of the sections below the showcase, from the top of the page. */
const SECTION_TITLES = [
  "One Place for the Look",
  "Data Table",
  "Ready for AI Agents",
  "Start in Three Steps",
];

/** The `h3` titles of the steps in "Ready for AI Agents", from the first step. */
const AGENT_STEP_TITLES = [
  "Install the Skill",
  "Install the Packages",
  "Point the Agent to the Guides",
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

/** Renders the home page and returns its `<main>` and the `<header>` that holds the `h1`. */
const renderHero = async () => {
  const { main } = await renderHome();
  const hero = main.querySelector("h1")?.closest("header");
  if (hero == null) {
    throw new Error("The home page has no header around its h1.");
  }
  return { main, hero };
};

describe("the home page", () => {
  it("shows no count of the components", async () => {
    const { main } = await renderHome();

    expect(main.textContent).not.toContain(COUNT_LINE_START);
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

  it("shows the hero as the tagline, the h1, See the components and Get started", async () => {
    const { hero } = await renderHero();
    const elements = Array.from(hero.querySelectorAll("*"));
    const findLink = (text: string) =>
      elements.findIndex(
        (element) =>
          element.tagName === "A" && element.textContent.trim() === text,
      );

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
      { name: COMPONENTS_LINK, position: findLink(COMPONENTS_LINK) },
      { name: START_LINK, position: findLink(START_LINK) },
    ];
    const missing = parts.filter(({ position }) => position < 0);
    const order = [...parts]
      .sort((first, second) => first.position - second.position)
      .map(({ name }) => name);

    expect(missing).toEqual([]);
    expect(order).toEqual(["tagline", "h1", COMPONENTS_LINK, START_LINK]);
  });

  it.each([
    { text: COMPONENTS_LINK, href: "/components" },
    { text: START_LINK, href: "/guides/installation" },
  ])("links $text in the hero to $href", async ({ text, href }) => {
    const { hero } = await renderHero();

    const targets = Array.from(hero.querySelectorAll("a"))
      .filter((link) => link.textContent.trim() === text)
      .map((link) => link.getAttribute("href"));

    expect(targets).toEqual([href]);
  });

  it("shows no install command in the hero", async () => {
    const { hero } = await renderHero();

    expect(hero.querySelectorAll("code")).toHaveLength(0);
    expect(hero.textContent).not.toContain(INSTALL_COMMAND);
  });

  it("has no Install HARMOS UI link", async () => {
    const { main } = await renderHome();

    const links = Array.from(main.querySelectorAll("a"), (link) =>
      link.textContent.trim(),
    );

    expect(links).not.toContain(OLD_INSTALL_LINK);
  });

  it("keeps the section titles in their order under one h1", async () => {
    const { elements } = await renderHome();

    // The cards of the showcase have their own `h2` titles, which are not section titles.
    const titles = elements
      .filter(
        (element) =>
          element.tagName === "H2" &&
          element.closest('section[aria-label="Components in use"]') == null,
      )
      .map((element) => element.textContent.trim());
    const mainTitles = elements.filter((element) => element.tagName === "H1");

    expect(titles).toEqual(SECTION_TITLES);
    expect(mainTitles).toHaveLength(1);
  });

  it("lists the three agent steps in their order under Ready for AI Agents", async () => {
    const { main } = await renderHome();
    const section = Array.from(main.querySelectorAll("h2"))
      .find((title) => title.textContent.trim() === "Ready for AI Agents")
      ?.closest("section");
    if (section == null) {
      throw new Error("The home page has no section Ready for AI Agents.");
    }

    const titles = Array.from(
      section.querySelectorAll("ol > li"),
      (step) => step.querySelector("h3")?.textContent.trim() ?? null,
    );

    expect(titles).toEqual(AGENT_STEP_TITLES);
  });
});
