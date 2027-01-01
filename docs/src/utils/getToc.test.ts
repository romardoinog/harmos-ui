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
      { id: "set-up", title: "Set Up", depth: 0 },
      { id: "dark-mode", title: "Dark Mode", depth: 0 },
    ]);
  });

  it("is empty for a text without such a heading", () => {
    expect(getToc("# Title\n\nText.")).toEqual([]);
  });

  it("formats minor words, component names and acronyms in headings and keeps ids from the original headings", () => {
    const text = [
      "## The guide in each package",
      "## use TextField And IconButton",
      "## work with API options for",
      "## with a label",
    ].join("\n");

    expect(getToc(text)).toEqual([
      {
        id: "the-guide-in-each-package",
        title: "The Guide in Each Package",
        depth: 0,
      },
      {
        id: "use-textfield-and-iconbutton",
        title: "Use TextField and IconButton",
        depth: 0,
      },
      {
        id: "work-with-api-options-for",
        title: "Work with API Options For",
        depth: 0,
      },
      { id: "with-a-label", title: "With a Label", depth: 0 },
    ]);
  });

  it("formats hyphenated words and non-ASCII letters in headings and preserves inline code", () => {
    const text = [
      "## use the read-only field",
      "## Use `disabled` prop",
      "## café and école",
    ].join("\n");

    expect(getToc(text)).toEqual([
      {
        id: "use-the-read-only-field",
        title: "Use the Read-Only Field",
        depth: 0,
      },
      { id: "use-disabled-prop", title: "Use `disabled` Prop", depth: 0 },
      { id: "caf-and-cole", title: "Café and École", depth: 0 },
    ]);
  });
});
