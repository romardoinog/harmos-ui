import { describe, expect, it } from "vitest";

import { type ApiProp } from "../types/api.types";
import { getPropInfo } from "./getPropInfo";

function getProp(
  name: string,
  { isRequired = false, description = "" } = {},
): ApiProp {
  return {
    name,
    type: "string",
    isRequired,
    defaultValue: null,
    description,
  };
}

describe("the label of a name and whether a person must set it", () => {
  it.each([
    ["a required prop", "Button", "open", true, "open", true],
    ["an optional prop", "Button", "size", false, "size", false],
    [
      "a required column option",
      "DataTableColumn",
      "field",
      true,
      "field",
      true,
    ],
    [
      "an optional column option",
      "DataTableColumn",
      "width",
      false,
      "width",
      false,
    ],
    ["a required member of a type", "SortItem", "field", true, "field", false],
    ["an optional member of a type", "SortItem", "sort", false, "sort?", false],
  ])("%s", (_, owner, name, isRequired, label, isMarkedRequired) => {
    const info = getPropInfo(owner, getProp(name, { isRequired }));

    expect(info.label).toBe(label);
    expect(info.isRequired).toBe(isMarkedRequired);
  });
});

describe("the description of a name", () => {
  it.each([
    [
      "the comment of the code wins over every text of the site",
      "ActionsCell",
      getProp("id", { description: "A comment." }),
      "A comment.",
    ],
    [
      "the data table text wins over the shared text",
      "ActionsCell",
      getProp("id"),
      "The id of the row. Spread the params of `renderCell` to pass it.",
    ],
    [
      "the data table text also describes a member of a type",
      "DataTableState",
      getProp("undoSteps"),
      "The changes that a person can take back.",
    ],
    [
      "the text of one component wins over the shared text",
      "Modal",
      getProp("open"),
      "Whether it is open. The app keeps the state.",
    ],
    [
      "a component without a text of its own gets the shared text",
      "Button",
      getProp("fullWidth"),
      "Makes it as wide as its parent.",
    ],
    ["a type does not get the shared text", "RowNode", getProp("children"), ""],
    [
      "a name without any text stays empty",
      "Button",
      getProp("noSuchName"),
      "",
    ],
  ])("%s", (_, owner, prop, description) => {
    expect(getPropInfo(owner, prop).description).toBe(description);
  });
});
