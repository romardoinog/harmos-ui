import { describe, expect, it } from "vitest";

import { type ApiProp } from "../types/api.types";
import { pickMembers } from "./pickMembers";

const MEMBERS: ReadonlyArray<ApiProp> = [
  "history.undo",
  "sort",
  "historyStackSize",
  "history.redo",
  "filter",
].map((name) => ({
  name,
  type: "string",
  isRequired: false,
  defaultValue: null,
  description: "",
}));

function getNames(names: ReadonlyArray<string>): Array<string> {
  return pickMembers(MEMBERS, names).map(({ name }) => name);
}

describe("the members that a page lists", () => {
  it("come in the order of the listed names", () => {
    expect(getNames(["filter", "sort"])).toEqual(["filter", "sort"]);
  });

  it("include every method of a listed group, and no name that only starts like it", () => {
    expect(getNames(["history"])).toEqual(["history.undo", "history.redo"]);
  });

  it("include one method of a group when the page lists only it", () => {
    expect(getNames(["history.redo"])).toEqual(["history.redo"]);
  });

  it("leave out a listed name that does not exist", () => {
    expect(getNames(["noSuchName", "sort"])).toEqual(["sort"]);
  });
});
