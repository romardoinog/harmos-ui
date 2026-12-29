import { describe, expect, it } from "vitest";

import { getToc } from "./getToc";

describe("the table of contents of a guide", () => {
  it("lists the second level headings with their ids, in the order of the text", () => {
    const text = [
      "# The page title",
      "## Set up",
      "A line that says ## no heading.",
      "### A step",
      "1. Write this:",
      "   ```md",
      "   ## Inside a code block of a step",
      "   ```",
      "## Dark mode",
    ].join("\n");

    expect(getToc(text)).toEqual([
      { id: "set-up", title: "Set Up" },
      { id: "dark-mode", title: "Dark Mode" },
    ]);
  });

  it("is empty for a text without such a heading", () => {
    expect(getToc("# Title\n\nText.")).toEqual([]);
  });
});
