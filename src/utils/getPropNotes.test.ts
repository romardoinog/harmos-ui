import { describe, expect, it } from "vitest";

import { getPropNotes } from "./getPropNotes";

describe("the notes of the props that work with one element only", () => {
  it("say with or without which prop each one works", () => {
    const notes = getPropNotes([
      {
        tag: "input",
        switchProp: "multiline",
        switchValue: false,
        onlyProps: ["type"],
      },
      {
        tag: "textarea",
        switchProp: "multiline",
        switchValue: true,
        onlyProps: ["minRows", "maxRows"],
      },
    ]);

    expect(Object.fromEntries(notes)).toEqual({
      type: "Only without `multiline`.",
      minRows: "Only with `multiline`.",
      maxRows: "Only with `multiline`.",
    });
  });

  it("are none for a component with one element", () => {
    const notes = getPropNotes([
      { tag: "button", switchProp: null, switchValue: false, onlyProps: [] },
    ]);

    expect(notes.size).toBe(0);
  });
});
