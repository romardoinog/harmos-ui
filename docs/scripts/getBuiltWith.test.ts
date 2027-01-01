import { describe, expect, it } from "vitest";

import { getBuiltWith } from "./getBuiltWith";

const NAMES: ReadonlySet<string> = new Set(["Calendar", "Fab", "DatePicker"]);
const SELF = "DatePicker";

describe("the components that a built file is built with", () => {
  it.each([
    [
      "a default import of a documented component",
      'import Calendar from "./Calendar.js";\nfunction DatePicker() { return jsx(Calendar, {}); }',
      ["Calendar"],
    ],
    [
      "an import of a helper",
      'import { cn } from "../utils/cn.js";\nfunction DatePicker() { return cn("a"); }',
      [],
    ],
    [
      "two imports of the same component",
      'import Fab from "./Fab.js";\nimport Fab from "./Fab.js";\nfunction DatePicker() { return jsx(Fab, {}); }',
      ["Fab"],
    ],
    [
      "an import of the component itself",
      'import DatePicker from "./DatePicker.js";\nfunction DatePicker() { return jsx(DatePicker, {}); }',
      [],
    ],
    [
      "a named import with another local name",
      'import { Calendar as C } from "./Calendar.js";\nfunction DatePicker() { return jsx(C, {}); }',
      ["Calendar"],
    ],
    [
      "an import of a name that the site does not document",
      'import Popover from "./Popover.js";\nfunction DatePicker() { return jsx(Popover, {}); }',
      [],
    ],
    [
      "an import of a documented name from another package",
      'import { Calendar } from "@base-ui/react/calendar";\nfunction DatePicker() { return jsx(Calendar, {}); }',
      [],
    ],
    [
      "two components, in the order of the imports",
      'import Fab from "./Fab.js";\nimport Calendar from "./Calendar.js";\nfunction DatePicker() { return jsx(Calendar, { children: jsx(Fab, {}) }); }',
      ["Fab", "Calendar"],
    ],
    [
      "no import of code that does not declare the component",
      'import Calendar from "./Calendar.js";\nimport Fab from "./Fab.js";',
      [],
    ],
  ])("reads %s", (_, code, expected) => {
    expect(getBuiltWith(code, NAMES, SELF)).toEqual(expected);
  });
});

/** One built file with two components, of which only `Card` uses the import. */
const TWO_COMPONENTS = [
  'import Paper from "./Paper.js";',
  "function Card() { return jsx(Paper, {}); }",
  'function CardContent() { return jsx("div", {}); }',
].join("\n");

/** One built file that imports under another name, which only `DatePicker` uses. */
const ALIAS = [
  'import { Calendar as C } from "./Calendar.js";',
  "function DatePicker() { return jsx(C, {}); }",
  "function Other() { return null; }",
].join("\n");

describe("the components that one declaration of a built file is built with", () => {
  it.each([
    {
      rule: "an import that the component uses",
      code: TWO_COMPONENTS,
      names: ["Paper", "Card", "CardContent"],
      self: "Card",
      expected: ["Paper"],
    },
    {
      rule: "no import that only another component of the file uses",
      code: TWO_COMPONENTS,
      names: ["Paper", "Card", "CardContent"],
      self: "CardContent",
      expected: [],
    },
    {
      rule: "an import that a local helper of the component uses",
      code: [
        'import Fab from "./Fab.js";',
        "var Action = () => jsx(Fab, {});",
        "function SpeedDial() { return jsx(Action, {}); }",
      ].join("\n"),
      names: ["Fab"],
      self: "SpeedDial",
      expected: ["Fab"],
    },
    {
      rule: "the import of a component that is declared with var",
      code: [
        'import Menu from "./Menu.js";',
        "var MenubarMenu = (props) => jsx(Menu, props);",
      ].join("\n"),
      names: ["Menu"],
      self: "MenubarMenu",
      expected: ["Menu"],
    },
    {
      rule: "an import that the component uses under another name",
      code: ALIAS,
      names: ["Calendar"],
      self: "DatePicker",
      expected: ["Calendar"],
    },
    {
      rule: "no aliased import that the component does not use",
      code: ALIAS,
      names: ["Calendar"],
      self: "Other",
      expected: [],
    },
    {
      rule: "the import of a component that calls itself",
      code: [
        'import Fab from "./Fab.js";',
        "function Tree() { return jsx(Tree, { children: jsx(Fab, {}) }); }",
      ].join("\n"),
      names: ["Fab"],
      self: "Tree",
      expected: ["Fab"],
    },
  ])("reads $rule, for $self", ({ code, names, self, expected }) => {
    expect(getBuiltWith(code, new Set(names), self)).toEqual(expected);
  });
});
