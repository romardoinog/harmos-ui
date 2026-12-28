import { describe, expect, it } from "vitest";

import { getImportCode } from "./getImportCode";

describe("the import of a page", () => {
  it.each([
    [
      "names at most the first three exports",
      ["Card", "CardHeader", "CardContent", "CardActions"],
      false,
      'import { Card, CardHeader, CardContent } from "@romardoinog/harmos-ui";',
    ],
    [
      "takes the package of the main function",
      ["useDataTable"],
      false,
      'import { useDataTable } from "@romardoinog/harmos-ui-data-table";',
    ],
    [
      "takes Toolbar from Harmos UI on a component page",
      ["Toolbar"],
      false,
      'import { Toolbar } from "@romardoinog/harmos-ui";',
    ],
    [
      "takes Toolbar from the data table on a data table page",
      ["Toolbar"],
      true,
      'import { Toolbar } from "@romardoinog/harmos-ui-data-table";',
    ],
  ])("%s", (_, api, isDataTable, code) => {
    expect(getImportCode(api, isDataTable)).toBe(code);
  });

  it.each([false, true])(
    "is missing for a page without names (data table: %s)",
    (isDataTable) => {
      expect(getImportCode([], isDataTable)).toBeNull();
    },
  );
});
