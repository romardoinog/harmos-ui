import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

const TAGLINE = "Less clutter, more control";

const INSTALL_COMMAND = "bun add @romardoinog/harmos-ui";

/** The text of the first button of the hero, which stands under the command. */
const HERO_BUTTON = "Install HARMOS UI";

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

  it("shows the install command in the hero, between the h1 and the buttons", async () => {
    const { elements } = await renderHome();

    const title = elements.findIndex((element) => element.tagName === "H1");
    const command = elements.findIndex(
      (element) =>
        element.tagName === "CODE" && element.textContent === INSTALL_COMMAND,
    );
    const button = elements.findIndex(
      (element) =>
        element.tagName === "A" && element.textContent === HERO_BUTTON,
    );

    expect(command).toBeGreaterThan(title);
    expect(command).toBeLessThan(button);
  });
});
