import { describe, expect, it } from "vitest";

import { getSlug } from "./getSlug";

describe("the id of a heading", () => {
  it.each([
    ["Dark mode", "dark-mode"],
    ["  Rows & columns (new)! ", "rows-columns-new"],
    ["The `sx` prop", "the-sx-prop"],
    ["React 19", "react-19"],
  ])("of %j is %j", (title, id) => {
    expect(getSlug(title)).toBe(id);
  });
});
