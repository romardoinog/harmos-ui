import { describe, expect, it } from "vitest";

import Sizes from "../examples/button/Sizes";
import sizesFile from "../examples/button/Sizes.tsx?raw";
import { loadExample } from "./loadExample";

describe("an example of a page", () => {
  it("loads as the component of its file and the code without the last line break", async () => {
    const { Component, code } = await loadExample("button", "Sizes");

    expect(Component).toBe(Sizes);
    expect(`${code}\n`).toBe(sizesFile);
    expect(code.endsWith("}")).toBe(true);
  });

  it("is loaded once: the same file gets the same promise", () => {
    const first = loadExample("button", "Sizes");

    expect(loadExample("button", "Sizes")).toBe(first);
    expect(loadExample("button", "Colours")).not.toBe(first);
  });

  it.each([
    ["button", "NoSuchExample"],
    // The tests beside the examples do not belong in the built site.
    ["__tests__", "everyExample.test"],
  ])("fails for %s/%s, which is no example", async (folder, file) => {
    await expect(loadExample(folder, file)).rejects.toThrow(
      `There is no example at ../examples/${folder}/${file}.tsx`,
    );
  });
});
