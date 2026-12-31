import { describe, expect, it, vi } from "vitest";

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

  const minorWords = [
    ["a", "A"],
    ["an", "An"],
    ["the", "The"],
    ["and", "And"],
    ["but", "But"],
    ["or", "Or"],
    ["nor", "Nor"],
    ["for", "For"],
    ["so", "So"],
    ["yet", "Yet"],
    ["as", "As"],
    ["at", "At"],
    ["by", "By"],
    ["in", "In"],
    ["of", "Of"],
    ["on", "On"],
    ["per", "Per"],
    ["to", "To"],
    ["via", "Via"],
    ["vs", "Vs"],
    ["with", "With"],
  ] as const;

  it.each(minorWords)(
    "lowercases the minor word %s in the middle of a title",
    (minor) => {
      expect(toTitleCase(`start ${minor} end`)).toBe(`Start ${minor} End`);
    },
  );

  it.each(minorWords)(
    "lowercases the capitalized minor word %s in the middle of a title",
    (minor, capital) => {
      expect(toTitleCase(`Start ${capital} End`)).toBe(`Start ${minor} End`);
    },
  );

  it.each(minorWords)(
    "capitalizes the minor word %s when it is first, last or alone",
    (minor, capital) => {
      expect(toTitleCase(`${minor} pages`)).toBe(`${capital} Pages`);
      expect(toTitleCase(`pages ${minor}`)).toBe(`Pages ${capital}`);
      expect(toTitleCase(`  ${minor} pages ${minor}  `)).toBe(
        `${capital} Pages ${capital}`,
      );
      expect(toTitleCase(minor)).toBe(capital);
    },
  );

  it.each([
    ["overview", "Overview"],
    ["x", "X"],
  ])("formats the single word %j as %j", (input, expected) => {
    expect(toTitleCase(input)).toBe(expected);
  });

  it("capitalizes major words that contain or begin with a minor word", () => {
    expect(toTitleCase("android theme other inputs totals")).toBe(
      "Android Theme Other Inputs Totals",
    );
  });

  it.each([
    ["from", "From"],
    ["between", "Between"],
    ["before", "Before"],
    ["after", "After"],
    ["within", "Within"],
  ])(
    "capitalizes %s because it is not a listed minor word",
    (word, capital) => {
      expect(toTitleCase(`pages ${word} server`)).toBe(
        `Pages ${capital} Server`,
      );
    },
  );

  it.each([
    "TextField",
    "IconButton",
    "Button",
    "Select",
    "useTheme",
    "apiRef",
  ])(
    "keeps the component or code name %s unchanged in every position",
    (name) => {
      expect(toTitleCase(name)).toBe(name);
      expect(toTitleCase(`${name} and forms`)).toBe(`${name} and Forms`);
      expect(toTitleCase(`use ${name} with forms`)).toBe(
        `Use ${name} with Forms`,
      );
      expect(toTitleCase(`forms for ${name}`)).toBe(`Forms for ${name}`);
    },
  );

  it.each([
    ["API and UI", "API and UI"],
    ["work with CSV files", "Work with CSV Files"],
    ["export to JSON", "Export to JSON"],
    ["(ARIA) labels", "(ARIA) Labels"],
  ])("keeps acronyms when formatting %j", (input, expected) => {
    expect(toTitleCase(input)).toBe(expected);
  });

  it.each([
    ["what is new?", "What Is New?"],
    ["(overview) and [details]", "(Overview) and [Details]"],
    ["sort, filter, and page", "Sort, Filter, and Page"],
    ['"fields" and "forms"', '"Fields" and "Forms"'],
    ["user's guide", "User's Guide"],
    ["sort & filter", "Sort & Filter"],
    ["...", "..."],
    [
      "use (TextField) or [IconButton], please",
      "Use (TextField) or [IconButton], Please",
    ],
    ["IconButton and TextField:", "IconButton and TextField:"],
    ["fields (and) forms", "Fields (and) Forms"],
    ["what is it for?", "What Is It For?"],
  ])("keeps punctuation and hyphens when formatting %j", (input, expected) => {
    expect(toTitleCase(input)).toBe(expected);
  });

  it("capitalizes each major part of hyphenated words and keeps component names", () => {
    expect(toTitleCase("use the read-only field")).toBe(
      "Use the Read-Only Field",
    );
    expect(toTitleCase("TextField-based forms with IconButton")).toBe(
      "TextField-Based Forms with IconButton",
    );
  });

  it.each([
    ["read-only", "Read-Only"],
    ["click-away listener", "Click-Away Listener"],
    ["drag-and-drop sorting", "Drag-and-Drop Sorting"],
    ["out-of-the-box support", "Out-of-the-Box Support"],
    ["End-To-End tests", "End-to-End Tests"],
    ["in-app messages", "In-App Messages"],
    ["use in-app and on-screen controls", "Use In-App and On-Screen Controls"],
    ["use the built-in filter", "Use the Built-in Filter"],
    ["use the built-in", "Use the Built-In"],
    ["built-in", "Built-In"],
    ["sort by read-only and", "Sort by Read-Only And"],
    ["API-based forms", "API-Based Forms"],
    ["sort - filter", "Sort - Filter"],
  ])("formats the hyphenated title %j as %j", (input, expected) => {
    expect(toTitleCase(input)).toBe(expected);
  });

  it("keeps an already formatted title unchanged", () => {
    expect(toTitleCase("Agent Guide for Tables")).toBe(
      "Agent Guide for Tables",
    );
  });

  it("formats labels separated by tabs or line breaks", () => {
    expect(toTitleCase("\twith\tthe\nTextField\t")).toBe("With the TextField");
  });

  it.each([" ", "   ", "\n\t"])(
    "returns the blank string %j unchanged",
    (input) => {
      expect(toTitleCase(input)).toBe(input);
    },
  );

  it.each([
    ["Use `disabled` prop", "Use `disabled` Prop"],
    ["`disabled` and enabled states", "`disabled` and Enabled States"],
    ["when to use `disabled`", "When to Use `disabled`"],
    ["`read-only`", "`read-only`"],
    [
      "use `aria-label` with `école` text",
      "Use `aria-label` with `école` Text",
    ],
    ["set `default  value AND` prop", "Set `default  value AND` Prop"],
    ["what is (`disabled`)?", "What Is (`disabled`)?"],
  ])("keeps inline code unchanged when formatting %j", (input, expected) => {
    expect(toTitleCase(input)).toBe(expected);
  });

  it.each([
    ["école", "École"],
    ["école and menu", "École and Menu"],
    ["the über element", "The Über Element"],
    ["(école) and [élan]", "(École) and [Élan]"],
    ["école-été menu", "École-Été Menu"],
    ["hello-école menu", "Hello-École Menu"],
  ])("capitalizes non-ASCII letters when formatting %j", (input, expected) => {
    expect(toTitleCase(input)).toBe(expected);
  });

  it("gives the same title when the language of the browser is Turkish", () => {
    const toUpper = String.prototype.toLocaleUpperCase;
    const toLower = String.prototype.toLocaleLowerCase;
    const upperSpy = vi
      .spyOn(String.prototype, "toLocaleUpperCase")
      .mockImplementation(function (this: string) {
        return toUpper.call(this, "tr");
      });
    const lowerSpy = vi
      .spyOn(String.prototype, "toLocaleLowerCase")
      .mockImplementation(function (this: string) {
        return toLower.call(this, "tr");
      });

    try {
      expect(toTitleCase("your own icon")).toBe("Your Own Icon");
      expect(toTitleCase("the id of a row")).toBe("The Id of a Row");
      expect(toTitleCase("INDEX page")).toBe("INDEX Page");
    } finally {
      upperSpy.mockRestore();
      lowerSpy.mockRestore();
    }
  });
});
