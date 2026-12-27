import { type GuideDoc } from "../types/docs.types";

/** The guides, in reading order. */
export const GUIDE_DOCS: ReadonlyArray<GuideDoc> = [
  {
    slug: "installation",
    title: "Installation",
    summary: "Add the packages and the styles to an app.",
  },
  {
    slug: "usage",
    title: "Usage",
    summary: "The props that every component shares.",
  },
  {
    slug: "theme",
    title: "Theme",
    summary: "Change every component from one place.",
  },
  {
    slug: "colours",
    title: "Colours and dark mode",
    summary: "Change the colours, the font and the corners.",
  },
  {
    slug: "style-settings",
    title: "Style settings",
    summary: "Change the borders, the shadows, the room and the focus ring.",
  },
  {
    slug: "variants",
    title: "New variants and colours",
    summary: "Add your own look to a component, with types.",
  },
  {
    slug: "own-component",
    title: "Your own component",
    summary: "Give a component of your app a place in the theme.",
  },
  {
    slug: "from-material-ui",
    title: "Move from Material UI",
    summary: "What stays the same, and what changes.",
  },
  {
    slug: "ai-agents",
    title: "Work with AI agents",
    summary: "Give an AI agent the guides that the packages bring.",
  },
  {
    slug: "agent-guide",
    title: "Agent guide",
    summary:
      "The text that an AI agent, for example Claude Code, reads before it writes a screen. The package brings the same file.",
  },
];

/** Returns a guide, or null if the address is wrong. */
export function getGuideDoc(slug: string): GuideDoc | null {
  return GUIDE_DOCS.find((guide) => guide.slug === slug) ?? null;
}
