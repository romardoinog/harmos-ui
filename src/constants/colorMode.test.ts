import { describe, expect, it } from "vitest";

import { MODE_SCRIPT } from "./colorMode";

import { runInNewContext } from "node:vm";

/** Runs the script of the page head with stand-ins, and returns the data attributes it sets. */
function runScript(globals: object): Record<string, string> {
  const dataset: Record<string, string> = {};
  const document = { documentElement: { dataset } };
  // `defineProperties` keeps a getter, which a spread would call before the script runs.
  const context = Object.defineProperties(
    { document },
    Object.getOwnPropertyDescriptors(globals),
  );
  runInNewContext(MODE_SCRIPT, context);
  return dataset;
}

/** A storage that holds the mode under the key of the site. */
function makeStorage(mode: string | null) {
  return {
    getItem: (key: string) => (key === "harmos-ui-mode" ? mode : null),
  };
}

describe("the script that sets the colour mode before the first paint", () => {
  it.each(["dark", "light"])("sets the saved mode %s", (mode) => {
    expect(runScript({ localStorage: makeStorage(mode) })).toEqual({
      theme: mode,
    });
  });

  it("sets nothing without a saved mode, so the system decides", () => {
    expect(runScript({ localStorage: makeStorage(null) })).toEqual({});
  });

  it.each<[string, object]>([
    [
      "the browser denies the storage",
      {
        get localStorage(): never {
          throw new Error("denied");
        },
      },
    ],
    [
      "a read of the storage fails",
      {
        localStorage: {
          getItem: () => {
            throw new Error("denied");
          },
        },
      },
    ],
  ])("sets nothing and does not fail when %s", (_, globals) => {
    expect(runScript(globals)).toEqual({});
  });
});
