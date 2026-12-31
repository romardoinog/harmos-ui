import { type ReactNode, Suspense, use, useMemo, useState } from "react";
import useThemeProps from "@romardoinog/harmos-ui/useThemeProps";

import { loadFormulaEditor } from "./components/editors/use-formula-editor-preload";
import ShellProvider from "./components/shell/ShellProvider";
import TableLayout from "./components/shell/TableLayout";
import useTableController from "./components/shell/use-table-controller";
import { TableContext } from "./core/table-context";
import { needsFormulas } from "./features/formulas/create-formulas";
import loadFormulaRuntime, {
  getFormulaRuntime,
} from "./features/formulas/utils/load-formula-runtime";
import { type DataTableProps } from "./types/props";

declare module "@romardoinog/harmos-ui/components" {
  interface ThemeComponents {
    DataTable: DataTableProps<object>;
  }
}

/** The wait of one table for the code of its formulas. Null until the table needs that code. */
interface FormulaWait {
  promise: Promise<void> | null;
}

const NO_PROPS: Pick<DataTableProps, "localeText"> = {};
const NO_ROWS: ReadonlyArray<object> = [];
// The promise of a table that has nothing to wait for. `use` reads `status` and returns at once.
// Without it, `use` suspends one time for each promise that it does not know, also a settled one.
const NO_WAIT: Promise<void> = Object.assign(Promise.resolve(), {
  status: "fulfilled",
  value: undefined,
});

const CALLBACK_NAME = /^on[A-Z]/;
// The props through which a table reaches the app or its data, and the ones the waiting table sets.
const LEFT_OUT: ReadonlySet<string> = new Set([
  "apiRef",
  "dataSource",
  "rows",
  "pinnedRows",
  "loading",
]);

let formulaCode: Promise<void> | null = null;
/** Whether a table of the page has waited for that code. It stays true, also after a failed load. */
let hasWaited = false;

async function loadBoth() {
  // Both must end before a table starts: with the engine still on its way, it would start early.
  const results = await Promise.allSettled([
    loadFormulaRuntime(),
    loadFormulaEditor(),
  ]);
  for (const result of results) {
    if (result.status === "fulfilled") continue;
    console.error(result.reason);
    // The next table asks again, for example after the network is back.
    formulaCode = null;
  }
}

/**
 * Loads the code that a table with formulas needs before it starts: the engine and the editor of a
 * formula. The promise never rejects, and the tables that wait at the same time share it.
 */
function loadFormulaCode(): Promise<void> {
  hasWaited = true;
  formulaCode ??= loadBoth();
  return formulaCode;
}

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

interface TableWithFormulasProps {
  props: DataTableProps;
  /** Lives in `DataTable`, because React drops the state of a component that waits at its start. */
  wait: FormulaWait;
}

/**
 * The table, which waits for the code of its formulas before it exists. A table that started
 * without that code would filter, page and measure with the text of each formula.
 */
function TableWithFormulas({ props, wait }: TableWithFormulasProps) {
  // New props that bring the first formula wait here too, so the table never gets them early.
  // Props without a formula never wait, also if a render that React threw away has set the wait.
  let promise = NO_WAIT;
  if (needsFormulas(props)) {
    // Only the engine changes what the rows hold. With the engine here, a table never waits for
    // the editor: a formula that opens before the editor is here takes the plain field.
    const isMissing = getFormulaRuntime() == null;
    if (wait.promise == null && isMissing) wait.promise = loadFormulaCode();
    // A table waits one time: if the load failed, it starts without the code, asks for it once more
    // and shows each formula as text.
    promise = wait.promise ?? NO_WAIT;
  }
  // React logs an error if a component suspends with `use` and skips it in the next render. That
  // render can have a new `wait` without a promise: if React drops a first render of `DataTable`, it
  // drops the state too. So after the first wait of the page, each render calls `use`. Before it,
  // no render does: a `use` in a test keeps a sync `act` from showing the parts that load on demand.
  if (hasWaited) use(promise);
  return <StartedTable props={props} />;
}

/** Returns the props of the waiting table: the same frame, no rows, and no way to reach the app. */
function getWaitingProps(props: DataTableProps): DataTableProps {
  const { label, columns, initialState } = props;
  const shared: Partial<DataTableProps> = Object.fromEntries(
    Object.entries(props).filter(
      ([name]) => !LEFT_OUT.has(name) && !CALLBACK_NAME.test(name),
    ),
  );
  const waitingProps = { ...shared, label, columns };
  // A panel opens outside of the frame, where a person could still use it.
  if (initialState?.openPanel != null) {
    waitingProps.initialState = { ...initialState, openPanel: null };
  }
  return { ...waitingProps, rows: NO_ROWS, loading: true };
}

/**
 * The table that shows while the code of the formulas loads: the frame and the titles of the real
 * one in the loading state. It is a second table that goes away with all that happens in it.
 */
function WaitingTable({ props }: { props: DataTableProps }) {
  return (
    // No control works here: a search or a download would act on a table without rows.
    <div inert className="contents">
      <StartedTable props={getWaitingProps(props)} />
    </div>
  );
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
  const [wait] = useState<FormulaWait>(() => ({ promise: null }));
  return (
    <Suspense fallback={<WaitingTable props={props} />}>
      <TableWithFormulas props={props} wait={wait} />
    </Suspense>
  );
}
