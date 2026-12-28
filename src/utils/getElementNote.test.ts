import { describe, expect, it } from "vitest";

import { type ApiElement } from "../types/api.types";
import { getElementNote } from "./getElementNote";

function getElement(
  tag: string,
  switchProp: string | null = null,
  switchValue = false,
): ApiElement {
  return { tag, switchProp, switchValue, onlyProps: [] };
}

describe("the note about the native element of a component", () => {
  it("is missing for a component that takes no other props", () => {
    expect(getElementNote([])).toBeNull();
  });

  it.each([
    ["a tag", "button", "`button` element"],
    ["an element without a tag name", "html", "HTML element"],
  ])("names %s", (_, tag, name) => {
    expect(getElementNote([getElement(tag)])).toBe(
      `It also takes every other prop of its ${name}, for example \`id\`, \`aria-label\` and event handlers.`,
    );
  });

  it("says which prop picks which of two elements", () => {
    const note = getElementNote([
      getElement("input", "multiline", false),
      getElement("textarea", "multiline", true),
    ]);

    expect(note).toBe(
      "It also takes every other prop of its native element, for example `id`, `aria-label` and event handlers. If `multiline` is false or not set, it is the `input` element. If `multiline` is true, it is the `textarea` element.",
    );
  });
});
