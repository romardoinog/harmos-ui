// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const REQUEST = "Add a settings card with a switch for dark mode.";

const TRACE_TITLES = [
  "Read the skill",
  "Read the guide",
  "Picked the components",
];

const GUIDE_PATH = "node_modules/@romardoinog/harmos-ui/AGENTS.md";

const CLAUDE_SKILL_PATH = ".claude/skills/harmos-ui/SKILL.md";

const AGENTS_SKILL_PATH = ".agents/skills/harmos-ui/SKILL.md";

/** Stubs the colour mode of the system. */
const stubSystemMode = (isDark: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-color-scheme: dark)" && isDark,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
};

const resetPage = () => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-switching");
};

// The first import transforms the package, which can take more than 5 seconds on a loaded machine.
beforeAll(async () => {
  await import("./HomeAgentExample");
}, 30_000);

// The hook of the colour mode keeps the choice in a variable of its module, so each test loads
// the example again.
beforeEach(() => {
  vi.resetModules();
  resetPage();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  resetPage();
});

const renderExample = async () => {
  const { default: HomeAgentExample } = await import("./HomeAgentExample");
  render(<HomeAgentExample />);
};

const press = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

const pressTab = (name: string) => press(screen.getByRole("tab", { name }));

const isSelected = (name: string) =>
  screen.getByRole("tab", { name }).getAttribute("aria-selected");

/** The open panel of one agent. */
const findPanel = (name: string) => screen.findByRole("tabpanel", { name });

const getTheme = () => document.documentElement.getAttribute("data-theme");

const getSwitch = () => screen.getByRole("switch", { name: "Dark mode" });

const pressSwitch = async () => {
  const input = getSwitch().closest("label")?.querySelector("input");
  if (input == null) throw new Error("The switch has no input.");
  // happy-dom toggles twice on a click of the switch: its label forwards the click before `preventDefault` runs.
  await press(input);
};

describe("the tabs of the example of a request", () => {
  it("shows Claude Code, Codex and Antigravity in this order, with Claude Code selected", async () => {
    await renderExample();

    const list = screen.getByRole("tablist", { name: "Agent" });
    const tabs = within(list)
      .getAllByRole("tab")
      .map((tab) => ({
        name: tab.textContent.trim(),
        selected: tab.getAttribute("aria-selected"),
      }));

    expect(tabs).toEqual([
      { name: "Claude Code", selected: "true" },
      { name: "Codex", selected: "false" },
      { name: "Antigravity", selected: "false" },
    ]);
  });

  // Each case starts on the tab of another agent, so the press has to change the panel.
  it.each([
    {
      agent: "Claude Code",
      from: "Codex",
      skillPath: CLAUDE_SKILL_PATH,
      otherPath: AGENTS_SKILL_PATH,
    },
    {
      agent: "Codex",
      from: "Claude Code",
      skillPath: AGENTS_SKILL_PATH,
      otherPath: CLAUDE_SKILL_PATH,
    },
    {
      agent: "Antigravity",
      from: "Claude Code",
      skillPath: AGENTS_SKILL_PATH,
      otherPath: CLAUDE_SKILL_PATH,
    },
  ])(
    "shows the skill file of $agent and the guide after a press on its tab",
    async ({ agent, from, skillPath, otherPath }) => {
      await renderExample();
      await pressTab(from);
      expect(isSelected(from)).toBe("true");

      await pressTab(agent);
      const panel = await findPanel(agent);

      expect(isSelected(agent)).toBe("true");
      expect(panel.textContent).toContain(skillPath);
      expect(panel.textContent).toContain(GUIDE_PATH);
      expect(panel.textContent).not.toContain(otherPath);
    },
  );

  it.each(["Claude Code", "Codex", "Antigravity"])(
    "shows the request, the three steps of the agent and its picks on the tab %s",
    async (agent) => {
      await renderExample();

      await pressTab(agent);
      const panel = await findPanel(agent);

      for (const text of [REQUEST, ...TRACE_TITLES, "Card", "Switch"]) {
        expect(panel.textContent).toContain(text);
      }
    },
  );
});

describe("the result card of the example of a request", () => {
  it("has the title Settings at level 3 and one switch named Dark mode", async () => {
    await renderExample();

    expect(
      screen.getByRole("heading", { level: 3, name: "Settings" }),
    ).toBeDefined();
    expect(screen.getAllByRole("switch")).toHaveLength(1);
    expect(getSwitch()).toBeDefined();
  });

  it.each([
    { system: "light", isDark: false, first: "dark", second: "light" },
    { system: "dark", isDark: true, first: "light", second: "dark" },
  ])(
    "switches the mode of a $system page to $first and back with its switch",
    async ({ isDark, first, second }) => {
      stubSystemMode(isDark);
      await renderExample();
      expect(getTheme()).toBeNull();
      expect(getSwitch().getAttribute("aria-checked")).toBe(String(isDark));

      await pressSwitch();

      expect(getTheme()).toBe(first);
      expect(getSwitch().getAttribute("aria-checked")).toBe(String(!isDark));

      await pressSwitch();

      expect(getTheme()).toBe(second);
      expect(getSwitch().getAttribute("aria-checked")).toBe(String(isDark));
    },
  );

  it("keeps the switch checked on the tab of another agent while the mode is dark", async () => {
    stubSystemMode(false);
    await renderExample();
    await pressSwitch();
    expect(getSwitch().getAttribute("aria-checked")).toBe("true");

    await pressTab("Codex");
    const panel = await findPanel("Codex");

    const other = within(panel).getByRole("switch", { name: "Dark mode" });
    expect(other.getAttribute("aria-checked")).toBe("true");
    expect(getTheme()).toBe("dark");
  });
});
