import { describe, expect, it } from "vitest";

import { getPagePath } from "../getPagePath";

describe("the path of a page that the menus compare", () => {
  it.each([
    ["/components/button/", "/components/button"],
    ["/components/button", "/components/button"],
    ["/data-table/", "/data-table"],
    ["/", "/"],
    ["", ""],
    ["/a//", "/a/"],
  ])("removes one slash at the end of %j and gives %j", (input, output) => {
    expect(getPagePath(input)).toBe(output);
  });
});
