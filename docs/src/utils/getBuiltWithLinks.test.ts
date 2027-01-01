import { describe, expect, it } from "vitest";

import { getBuiltWithLinks } from "./getBuiltWithLinks";

const CALENDAR = {
  name: "Calendar",
  href: "/components/calendar#api-Calendar",
};
const FAB = { name: "Fab", href: "/components/fab#api-Fab" };

describe("the links of a Built with line", () => {
  it.each([
    {
      rule: "leaves out a name that no component page documents",
      names: ["Calendar", "NoSuchComponent"],
      expected: [CALENDAR],
    },
    { rule: "gives no link for an empty list", names: [], expected: [] },
    {
      rule: "keeps the order of the names",
      names: ["Fab", "Calendar"],
      expected: [FAB, CALENDAR],
    },
  ])("$rule", ({ names, expected }) => {
    expect(getBuiltWithLinks(names)).toEqual(expected);
  });
});
