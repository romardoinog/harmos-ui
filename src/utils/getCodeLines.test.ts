import { describe, expect, it } from "vitest";

import { getCodeLines } from "./getCodeLines";

describe("the coloured lines of code", () => {
  const lines = getCodeLines("const a = 1;\n\nreturn a;", "tsx");

  it("keep every line and its text, also an empty line", () => {
    expect(
      lines.map((tokens) => tokens.map(({ text }) => text).join("")),
    ).toEqual(["const a = 1;", "", "return a;"]);
  });

  it("give each keyword its kind", () => {
    expect(lines[0]).toContainEqual({ text: "const", kind: "keyword" });
    expect(lines[2]).toContainEqual({ text: "return", kind: "keyword" });
  });

  it("stay plain for an unknown language", () => {
    expect(getCodeLines("const a = 1;\nreturn a;", "no-such-one")).toEqual([
      [{ text: "const a = 1;", kind: "identifier" }],
      [{ text: "return a;", kind: "identifier" }],
    ]);
  });
});
