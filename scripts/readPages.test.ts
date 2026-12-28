import { describe, expect, it } from "vitest";

import { API } from "../src/generated/api";
import { type DataTableDoc } from "../src/types/docs.types";
import { findWrongExports, findWrongNames } from "./readPages";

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

/** A data table page that lists the given names. */
function page(
  names: Pick<
    DataTableDoc,
    "props" | "columnOptions" | "methods" | "types"
  > = {},
): DataTableDoc {
  return {
    slug: "sorting",
    title: "Sorting",
    group: "Start",
    order: 1,
    summary: "",
    api: ["DataTable"],
    examples: [],
    ...names,
  };
}

describe("findWrongNames", () => {
  it.each([
    [
      "a prop",
      page({ props: ["rows", "notAProp"] }),
      'Page "sorting": there is no prop of DataTable "notAProp".',
    ],
    [
      "a column option",
      page({ columnOptions: ["notAnOption"] }),
      'Page "sorting": there is no column option "notAnOption".',
    ],
    [
      "a method",
      page({ methods: ["notAMethod"] }),
      'Page "sorting": there is no method of apiRef "notAMethod".',
    ],
    [
      "a type",
      page({ types: ["NotAType"] }),
      'Page "sorting": there is no exported type "NotAType".',
    ],
  ])("gives a message for %s that does not exist", (_kind, wrong, message) => {
    expect(findWrongNames([wrong], API)).toEqual([message]);
  });

  it("gives no message for names that exist and for a group of methods", () => {
    const correct = page({
      props: ["rows", "columns"],
      columnOptions: ["field"],
      methods: ["updateRows", "history"],
      types: ["FilterModel"],
    });

    expect(findWrongNames([correct, page()], API)).toEqual([]);
  });
});
