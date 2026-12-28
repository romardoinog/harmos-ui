import { type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { createTheme, ThemeProvider } from "@romardoinog/harmos-ui";
import { describe, expect, it } from "vitest";

import FlexCell from "../data-table/cells/FlexCell";
import RenderCell from "../data-table/cells/RenderCell";
import Custom from "../data-table/column-types/Custom";
import OwnField from "../data-table/filtering/OwnField";
import SameHeight from "../data-table/row-height/SameHeight";
import CustomCells from "../data-table/start/CustomCells";
import Orders from "../home/Orders";

type GroupVia = "initialState" | "rowGroupingModel";

interface GroupCase {
  example: string;
  Example: ComponentType;
  /** The column the rows are grouped by. Each of these columns has a custom cell. */
  field: string;
  /** The text the table shows for a group, without its count. */
  text: string;
  via?: GroupVia;
  /** Text that the HTML must not contain. */
  forbidden?: ReadonlyArray<string>;
}

const CASES: ReadonlyArray<GroupCase> = [
  {
    example: "cells/RenderCell",
    Example: RenderCell,
    field: "status",
    text: "Active",
  },
  {
    example: "cells/RenderCell",
    Example: RenderCell,
    field: "name",
    text: "Ana Cruz",
  },
  {
    example: "cells/FlexCell",
    Example: FlexCell,
    field: "progress",
    text: "35",
    forbidden: ["undefined"],
  },
  {
    example: "start/CustomCells",
    Example: CustomCells,
    field: "status",
    text: "late",
  },
  {
    example: "column-types/Custom",
    Example: Custom,
    field: "colour",
    text: "#1f5f8b",
  },
  {
    example: "row-height/SameHeight",
    Example: SameHeight,
    field: "name",
    text: "Ana Cruz",
  },
  {
    example: "filtering/OwnField",
    Example: OwnField,
    field: "stars",
    text: "4",
    via: "rowGroupingModel",
  },
  {
    example: "home/Orders",
    Example: Orders,
    field: "status",
    text: "Paid",
    via: "rowGroupingModel",
  },
];

/**
 * Renders an example in a table with its rows grouped by `field`. An example that sets its own
 * `initialState` replaces the one of the theme, so the theme sets `rowGroupingModel` for it.
 */
function renderGrouped(
  Example: ComponentType,
  field: string,
  via: GroupVia = "initialState",
): string {
  const defaultProps =
    via === "initialState"
      ? { initialState: { rowGrouping: { model: [field] } } }
      : { rowGroupingModel: [field] };
  const theme = createTheme({ components: { DataTable: { defaultProps } } });
  return renderToString(
    <ThemeProvider theme={theme}>
      <Example />
    </ThemeProvider>,
  );
}

/** Returns the text of the HTML, with the tags removed. The count of a group follows its name, as in `Active(2)`. */
function getText(html: string): string {
  return html.replace(/<[^>]+>/g, "");
}

describe("the examples with a custom cell, in a table with groups", () => {
  it("the server renderer draws the rows of a group", () => {
    const html = renderGrouped(RenderCell, "status");

    expect(html).toContain("Active");
    expect(html).toContain("Invited");
    expect(html).toContain("Blocked");
    expect(html).not.toContain("Ana Cruz");
  });

  it.each(CASES)(
    "$example shows the text of a group when the rows are grouped by $field",
    ({ Example, field, text, via, forbidden = [] }) => {
      const html = renderGrouped(Example, field, via);

      expect(getText(html)).toMatch(new RegExp(`${text}\\(\\d+\\)`));
      for (const word of forbidden) {
        expect(html).not.toContain(word);
      }
    },
  );
});
