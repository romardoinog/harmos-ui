import { describe, expect, it } from "vitest";

import { toTitleCase } from "./toTitleCase";

describe("toTitleCase", () => {
  it.each([
    ["Getting started", "Getting Started"],
    ["Data display", "Data Display"],
    ["Data table", "Data Table"],
    ["Sort, filter and page", "Sort, Filter and Page"],
    ["Grouping and analysis", "Grouping and Analysis"],
    ["Colours and dark mode", "Colours and Dark Mode"],
    ["Work with AI agents", "Work with AI Agents"],
    ["Agent guide for tables", "Agent Guide for Tables"],
    ["On this page", "On This Page"],
    ["Text field", "Text Field"],
    ["with a label", "With a Label"],
    ["Totals of groups", "Totals of Groups"],
    ["Copy and paste", "Copy and Paste"],
    ["Grows with its text", "Grows with Its Text"],
    ["ready for", "Ready For"],
    ["TextField", "TextField"],
    ["DataTable", "DataTable"],
    ["useMediaQuery", "useMediaQuery"],
    ["TextField API", "TextField API"],
    ["API", "API"],
    ["Overview", "Overview"],
    ["", ""],
  ])("formats %j as %j", (input, expected) => {
    expect(toTitleCase(input)).toBe(expected);
  });

  it("keeps a leading or trailing space only when the whole string is blank", () => {
    expect(toTitleCase("  data table  ")).toBe("Data Table");
  });
});
