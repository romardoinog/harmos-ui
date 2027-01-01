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

/** The `h3` titles of the steps in "Start in Three Steps", from the first step. */
const SETUP_STEP_TITLES = [
  "Add the Registry",
  "Install the Package",
  "Import the Styles",
];

const SHOWCASE = 'section[aria-label="Components in use"]';

/** The example of a request to an agent under "Ready for AI Agents". */
const EXAMPLE =
  'figure[aria-label="Example of a request to an agent and its result"]';

const EXAMPLE_REQUEST = "Add a settings card with a switch for dark mode.";

/** The skill file of Claude Code, the agent that the example opens with. */
const SKILL_PATH = ".claude/skills/harmos-ui/SKILL.md";

const GUIDE_PATH = "node_modules/@romardoinog/harmos-ui/AGENTS.md";

/** The titles of the showcase tiles that have a title and no control. */
const STATIC_TILE_TITLES = [
  "Storage",
  "Online now",
  "Activity",
  "Reviews",
  "Upload",
];

/** What a person can reach with the keyboard or press. */
const CONTROLS = "button, a[href], input, select, textarea";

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

/** Renders the home page and returns the `<section>` that has this `h2` title. */
const renderSection = async (title: string) => {
  const { main } = await renderHome();
  const section = Array.from(main.querySelectorAll("h2"))
    .find((heading) => heading.textContent.trim() === title)
    ?.closest("section");
  if (section == null) {
    throw new Error(`The home page has no section ${title}.`);
  }
  return section;
};

/** Renders the home page and returns the example of a request under "Ready for AI Agents". */
const renderExample = async () => {
  const section = await renderSection("Ready for AI Agents");
  const example = section.querySelector(EXAMPLE);
  if (example == null) {
    throw new Error("Ready for AI Agents has no example of a request.");
  }
  return example;
};

/** Renders the home page and returns the showcase with its cards: the elements of its columns. */
const renderShowcase = async () => {
  const { main } = await renderHome();
  const showcase = main.querySelector(SHOWCASE);
  if (showcase == null) {
    throw new Error("The home page has no showcase.");
  }
  // The levels of the showcase are the mask, the row, the columns and then the cards.
  const cards = Array.from(showcase.children)
    .flatMap((mask) => Array.from(mask.children))
    .flatMap((row) => Array.from(row.children))
    .flatMap((column) => Array.from(column.children));
  return { showcase, cards };
};

/** Renders the home page and returns the one card of the showcase that has this title. */
const renderTile = async (title: string) => {
  const { cards } = await renderShowcase();
  const found = cards.filter((card) =>
    Array.from(card.querySelectorAll("h2")).some(
      (heading) => heading.textContent.trim() === title,
    ),
  );
  const [tile] = found;
  if (found.length !== 1 || tile == null) {
    throw new Error(`The showcase has ${found.length} cards titled ${title}.`);
  }
  return tile;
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

  it("holds no other link in the hero than See the components and Get started", async () => {
    const { hero } = await renderHero();

    const links = Array.from(hero.querySelectorAll("a"), (link) =>
      link.textContent.trim(),
    );

    expect(links).toEqual([COMPONENTS_LINK, START_LINK]);
  });

  it("numbers the steps 1 to 3 in order under Start in Three Steps", async () => {
    const section = await renderSection("Start in Three Steps");

    // The number is the element with only digits that a step holds.
    const numbers = Array.from(section.querySelectorAll("ol > li"), (step) =>
      Array.from(step.querySelectorAll("span"))
        .map((span) => span.textContent.trim())
        .find((text) => /^\d+$/.test(text)),
    );

    expect(numbers).toEqual(["1", "2", "3"]);
  });

  it("shows the text of the section under Ready for AI Agents", async () => {
    const section = await renderSection("Ready for AI Agents");

    expect(section.textContent).toContain(
      "After the install, the agent reads the guide inside the package, which matches the installed version.",
    );
  });

  it("shows the example of a request with the tab Claude Code selected under Ready for AI Agents", async () => {
    const example = await renderExample();

    const selected = Array.from(
      example.querySelectorAll('[role="tab"][aria-selected="true"]'),
      (tab) => tab.textContent.trim(),
    );

    expect(selected).toEqual(["Claude Code"]);
  });

  it.each([
    { part: "the request of the person", text: EXAMPLE_REQUEST },
    { part: "the skill file of Claude Code", text: SKILL_PATH },
    { part: "the path of the guide", text: GUIDE_PATH },
  ])("shows $part in the example of a request", async ({ text }) => {
    const example = await renderExample();

    expect(example.textContent).toContain(text);
  });

  it("holds no other control than three tabs and one switch in the example of a request", async () => {
    const example = await renderExample();

    const buttonRoles = Array.from(
      example.querySelectorAll("button"),
      (button) => button.getAttribute("role"),
    );
    // The switch has a hidden input for forms, which nobody can reach.
    const others = example.querySelectorAll(
      'a[href], select, textarea, input:not([aria-hidden="true"])',
    );

    expect(buttonRoles).toEqual(["tab", "tab", "tab"]);
    expect(example.querySelectorAll('[role="switch"]')).toHaveLength(1);
    expect(others).toHaveLength(0);
  });

  it("shows no code block and no skill command under Ready for AI Agents", async () => {
    const section = await renderSection("Ready for AI Agents");

    expect(section.querySelectorAll("pre")).toHaveLength(0);
    expect(section.textContent).not.toContain("npx skills add");
  });

  it("holds the three step titles in one numbered list, under Start in Three Steps", async () => {
    const { main } = await renderHome();

    // A list with an `h3` is a list of steps. The lists of the examples have none.
    const stepLists = Array.from(main.querySelectorAll("ol"), (list) => ({
      section:
        list.closest("section")?.querySelector("h2")?.textContent.trim() ??
        null,
      titles: Array.from(list.querySelectorAll("h3"), (title) =>
        title.textContent.trim(),
      ),
    })).filter(({ titles }) => titles.length > 0);

    expect(stepLists).toEqual([
      { section: "Start in Three Steps", titles: SETUP_STEP_TITLES },
    ]);
  });

  it("shows no step title and no list of steps under Ready for AI Agents", async () => {
    const section = await renderSection("Ready for AI Agents");

    const titles = Array.from(section.querySelectorAll("h3"), (title) =>
      title.textContent.trim(),
    );
    const shown = SETUP_STEP_TITLES.filter((title) =>
      section.textContent.includes(title),
    );

    // The one `h3` is the title of the card in the example.
    expect(titles).toEqual(["Settings"]);
    expect(shown).toEqual([]);
    // The trace of the agent is an `ol` too, so only a list with an `h3` is a list of steps.
    expect(section.querySelectorAll("ol h3")).toHaveLength(0);
  });

  it("names each code block of One Place for the Look with its file, above the block", async () => {
    const section = await renderSection("One Place for the Look");
    const fileNames = ["theme.ts", "styles.css"];

    const parts = Array.from(section.querySelectorAll("*")).flatMap(
      (element) => {
        if (element.matches('figure[aria-label="Code"]')) return ["code block"];
        const text = element.textContent.trim();
        const isFileName =
          element.children.length === 0 && fileNames.includes(text);
        return isFileName ? [text] : [];
      },
    );

    expect(parts).toEqual([
      "theme.ts",
      "code block",
      "styles.css",
      "code block",
    ]);
  });

  it("has a copy button for each code block of One Place for the Look", async () => {
    const section = await renderSection("One Place for the Look");

    expect(
      section.querySelectorAll('button[aria-label="Copy the code"]'),
    ).toHaveLength(2);
  });

  it("keeps the link Set up an agent under Ready for AI Agents", async () => {
    const section = await renderSection("Ready for AI Agents");

    const links = Array.from(section.querySelectorAll("a"), (link) =>
      link.textContent.trim(),
    );

    expect(links).toEqual(["Set up an agent"]);
  });

  it("shows the three setup steps in order, each with one code block", async () => {
    const section = await renderSection("Start in Three Steps");

    const steps = Array.from(section.querySelectorAll("ol > li"), (step) => ({
      title: step.querySelector("h3")?.textContent.trim() ?? null,
      codeBlocks: step.querySelectorAll("pre").length,
    }));

    expect(steps).toEqual(
      SETUP_STEP_TITLES.map((title) => ({ title, codeBlocks: 1 })),
    );
  });

  it("shows the install command in the code block of the second setup step", async () => {
    const section = await renderSection("Start in Three Steps");

    const block = section.querySelectorAll("ol > li")[1]?.querySelector("pre");

    expect(block?.textContent.trim()).toBe(INSTALL_COMMAND);
  });
});

describe("the static tiles of the showcase", () => {
  it.each(STATIC_TILE_TITLES)(
    "shows the %s tile with no focusable element",
    async (title) => {
      const tile = await renderTile(title);
      const focusable = `${CONTROLS}, [tabindex="0"]`;

      expect(tile.matches(focusable)).toBe(false);
      expect(tile.querySelectorAll(focusable)).toHaveLength(0);
    },
  );

  it("shows one loading tile that a screen reader skips, with no focusable element", async () => {
    const { cards } = await renderShowcase();
    const focusable = `${CONTROLS}, [tabindex="0"]`;

    const hidden = cards.filter(
      (card) => card.getAttribute("aria-hidden") === "true",
    );

    expect(hidden).toHaveLength(1);
    expect(hidden[0]?.matches(focusable)).toBe(false);
    expect(hidden[0]?.querySelectorAll(focusable)).toHaveLength(0);
  });

  it("marks the two outer columns as the start edge and the end edge", async () => {
    const { cards } = await renderShowcase();

    const columns = Array.from(
      new Set(cards.map((card) => card.parentElement)),
    );
    const edges = columns.map(
      (column) => column?.getAttribute("data-edge") ?? null,
    );

    expect(edges).toEqual(["start", null, null, "end"]);
  });

  it("names the progress of the upload", async () => {
    const { showcase } = await renderShowcase();

    expect(
      showcase.querySelectorAll(
        '[role="progressbar"][aria-label="Upload progress"]',
      ),
    ).toHaveLength(1);
  });
});
