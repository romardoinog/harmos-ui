import { describe, expect, it } from "vitest";

import { getPagePrompt } from "../getPagePrompt";

describe("getPagePrompt", () => {
  it("returns the instruction, an empty line and the Markdown of the page", () => {
    const markdown = "# Button\n\nA button starts an action.\n";

    expect(getPagePrompt("Button", markdown)).toBe(
      'Here is the page "Button" of the Harmos UI documentation. Read it, and use it to answer my questions and to write code.\n\n# Button\n\nA button starts an action.\n',
    );
  });

  it("keeps quotes inside the title", () => {
    const markdown = "# Heading\n";

    expect(getPagePrompt('The "Button" page', markdown)).toBe(
      'Here is the page "The "Button" page" of the Harmos UI documentation. Read it, and use it to answer my questions and to write code.\n\n# Heading\n',
    );
  });
});
