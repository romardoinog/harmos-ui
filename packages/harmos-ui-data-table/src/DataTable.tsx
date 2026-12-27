import { useMemo } from "react";
import useThemeProps from "@romardoinog/harmos-ui/useThemeProps";

import ShellProvider from "./components/shell/ShellProvider";
import TableLayout from "./components/shell/TableLayout";
import useTableController from "./components/shell/use-table-controller";
import { TableContext } from "./core/table-context";
import { type DataTableProps } from "./types/props";

declare module "@romardoinog/harmos-ui/components" {
  interface ThemeComponents {
    DataTable: DataTableProps<object>;
  }
}

const NO_PROPS: Pick<DataTableProps, "localeText"> = {};

/** Joins the texts of the theme and of the table. A theme gives only whole props to a component. */
function useLocaleText(ownText: DataTableProps["localeText"]) {
  const { localeText: themeText } = useThemeProps("DataTable", NO_PROPS);
  return useMemo(() => ({ ...themeText, ...ownText }), [themeText, ownText]);
}

/**
 * A table that sorts, filters, groups, edits, pages and selects. On a narrow screen each row is a
 * card. For a plain table, use `Table` of `@romardoinog/harmos-ui`.
 */
export default function DataTable<Row extends object>(
  inProps: DataTableProps<Row>,
) {
  const localeText = useLocaleText(inProps.localeText);
  const props = useThemeProps("DataTable", inProps);
  const table = useTableController({ ...props, localeText });
  return (
    <TableContext value={table}>
      <ShellProvider>
        <TableLayout />
      </ShellProvider>
    </TableContext>
  );
}
