import { type ReactNode, Suspense, use, useMemo } from "react";
import useThemeProps from "@romardoinog/harmos-ui/useThemeProps";

import loadFormulaCode from "./components/shell/load-formula-code";
import ShellProvider from "./components/shell/ShellProvider";
import TableLayout from "./components/shell/TableLayout";
import useTableController from "./components/shell/use-table-controller";
import { TableContext } from "./core/table-context";
import { needsFormulas } from "./features/formulas/create-formulas";
import { getFormulaRuntime } from "./features/formulas/utils/load-formula-runtime";
import { type DataTableProps } from "./types/props";

declare module "@romardoinog/harmos-ui/components" {
  interface ThemeComponents {
    DataTable: DataTableProps<object>;
  }
}

const NO_PROPS: Pick<DataTableProps, "localeText"> = {};
const NO_ROWS: ReadonlyArray<object> = [];

/** Joins the texts of the theme and of the table. A theme gives only whole props to a component. */
function useLocaleText(ownText: DataTableProps["localeText"]) {
  const { localeText: themeText } = useThemeProps("DataTable", NO_PROPS);
  return useMemo(() => ({ ...themeText, ...ownText }), [themeText, ownText]);
}

function StartedTable({ props }: { props: DataTableProps }) {
  const table = useTableController(props);
  return (
    <TableContext value={table}>
      <ShellProvider>
        <TableLayout />
      </ShellProvider>
    </TableContext>
  );
}

/**
 * The table, which waits for the code of its formulas before it exists. A table that started
 * without that code would filter, page and measure with the text of each formula.
 */
function TableWithFormulas({ props }: { props: DataTableProps }) {
  // New props that bring the first formula wait here too, so the table never gets them early.
  if (needsFormulas(props) && getFormulaRuntime() == null) {
    use(loadFormulaCode());
  }
  return <StartedTable props={props} />;
}

/**
 * The table that shows while the code of the formulas loads: the frame and the titles of the real
 * one in the loading state. It gets no rows, no state, and no callback or ref of the app.
 */
function WaitingTable({ props }: { props: DataTableProps }) {
  const { label, columns, className, classes, localeText, slots } = props;
  const { height, density, hideFooter, pagination } = props;
  const { showToolbar, toolbarActions } = props;
  const waitingProps = {
    ...{ label, columns, className, classes, localeText, slots },
    ...{ height, density, hideFooter, pagination },
    ...{ showToolbar, toolbarActions },
    rows: NO_ROWS,
    loading: true,
  };
  return <StartedTable props={waitingProps} />;
}

/**
 * A table that sorts, filters, groups, edits, pages and selects. On a narrow screen each row is a
 * card. For a plain table, use `Table` of `@romardoinog/harmos-ui`.
 */
export default function DataTable<Row extends object>(
  inProps: DataTableProps<Row>,
): ReactNode;
export default function DataTable(inProps: DataTableProps) {
  const ownText = useLocaleText(inProps.localeText);
  const themedProps = useThemeProps("DataTable", inProps);
  const props = { ...themedProps, localeText: ownText };
  return (
    <Suspense fallback={<WaitingTable props={props} />}>
      <TableWithFormulas props={props} />
    </Suspense>
  );
}
