import { describe, expect, it } from "vitest";

import { API } from "../../src/generated/api";
import { findWrongExports } from "../readPages";

describe("findWrongExports", () => {
  it("gives one message with the slug and the name for a name that no package exports", () => {
    const messages = findWrongExports(
      [{ slug: "button", api: ["Button", "NotAComponent"] }],
      API,
    );

    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("button");
    expect(messages[0]).toContain("NotAComponent");
  });

  it("gives one message for each wrong name, on each page", () => {
    const messages = findWrongExports(
      [
        { slug: "first", api: ["Missing", "AlsoMissing"] },
        { slug: "second", api: ["Missing"] },
      ],
      API,
    );

    expect(messages).toHaveLength(3);
  });

  it("gives no message for a component and a hook that exist", () => {
    expect(API.components.Button).toBeDefined();
    expect(API.functions.useSnackbar).toBeDefined();
    expect(
      findWrongExports(
        [{ slug: "snackbar", api: ["Button", "useSnackbar"] }],
        API,
      ),
    ).toEqual([]);
  });
});
