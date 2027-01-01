// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import HomeAgentExample from "./HomeAgentExample";

const REQUEST = "Add a settings card with a switch for dark mode.";

const TRACE_TITLES = [
  "Read the skill",
  "Read the guide",
  "Picked the components",
];

const GUIDE_PATH = "node_modules/@romardoinog/harmos-ui/AGENTS.md";

const CLAUDE_SKILL_PATH = ".claude/skills/harmos-ui/SKILL.md";

const AGENTS_SKILL_PATH = ".agents/skills/harmos-ui/SKILL.md";

afterEach(() => {
  cleanup();
});

const renderExample = () => {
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

describe("the tabs of the example of a request", () => {
  it("shows Claude Code, Codex and Antigravity in this order, with Claude Code selected", () => {
    renderExample();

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
      renderExample();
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
      renderExample();

      await pressTab(agent);
      const panel = await findPanel(agent);

      for (const text of [REQUEST, ...TRACE_TITLES, "Card", "Switch"]) {
        expect(panel.textContent).toContain(text);
      }
    },
  );

  it("holds no switch and no heading", () => {
    renderExample();

    expect(screen.getByRole("tabpanel").textContent).toContain(REQUEST);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
  });
});
