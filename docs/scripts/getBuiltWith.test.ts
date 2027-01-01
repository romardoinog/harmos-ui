import { describe, expect, it } from "vitest";

import { getBuiltWith } from "./getBuiltWith";

const NAMES: ReadonlySet<string> = new Set(["Calendar", "Fab", "DatePicker"]);
const SELF = "DatePicker";

describe("the components that a built file is built with", () => {
  it.each([
    [
      "a default import of a documented component",
      'import Calendar from "./Calendar.js";',
      ["Calendar"],
    ],
    ["an import of a helper", 'import { cn } from "../utils/cn.js";', []],
    [
      "two imports of the same component",
      'import Fab from "./Fab.js";\nimport Fab from "./Fab.js";',
      ["Fab"],
    ],
    [
      "an import of the component itself",
      'import DatePicker from "./DatePicker.js";',
      [],
    ],
    [
      "a named import with another local name",
      'import { Calendar as C } from "./Calendar.js";',
      ["Calendar"],
    ],
    [
      "an import of a name that the site does not document",
      'import Popover from "./Popover.js";',
      [],
    ],
    [
      "an import of a documented name from another package",
      'import { Calendar } from "@base-ui/react/calendar";',
      [],
    ],
    [
      "two components, in the order of the imports",
      'import Fab from "./Fab.js";\nimport Calendar from "./Calendar.js";',
      ["Fab", "Calendar"],
    ],
  ])("reads %s", (_, code, expected) => {
    expect(getBuiltWith(code, NAMES, SELF)).toEqual(expected);
  });
});
