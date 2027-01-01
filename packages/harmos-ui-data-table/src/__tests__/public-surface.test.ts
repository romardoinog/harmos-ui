import { type MouseEvent } from "react";
import ts from "typescript";
import { describe, expect, expectTypeOf, it } from "vitest";

import packageJson from "../../package.json" with { type: "json" };
import type * as Entry from "../index";
import * as entry from "../index";

import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../..");

/** The paths that name a group of files or a style sheet, and no single source file. */
const PATHS_WITHOUT_SOURCE: ReadonlySet<string> = new Set([
  "./locales/*",
  "./styles.css",
]);

/** The paths of `exports` that name one built file for the code and one for the types. */
const MODULE_PATHS = Object.entries(packageJson.exports).flatMap(
  ([path, target]) => {
    if (typeof target === "string" || PATHS_WITHOUT_SOURCE.has(path)) return [];
    return [{ path, target }];
  },
);

/** Returns the source file of a built file. Null if there is none. */
function findSource(builtFile: string): string | null {
  const place = builtFile
    .replace(/^\.\/dist\//, "src/")
    .replace(/\.d\.ts$|\.js$/, "");
  const files = [`${place}.ts`, `${place}.tsx`];
  return files.find((file) => existsSync(join(ROOT, file))) ?? null;
}

/**
 * Reads the pattern of the test files out of the build script. An import would run the build, and a
 * copy of the pattern here would hide a change of the script.
 */
function readTestFilePattern(): RegExp {
  const script = readFileSync(join(ROOT, "scripts/build-package.ts"), "utf8");
  const source = /const TEST_FILE = \/(.+)\/;/.exec(script)?.[1];
  if (source === undefined) throw new Error("no TEST_FILE in the build script");
  return new RegExp(source);
}

/** Lists the source files that the build turns into JavaScript. */
function listBuiltSources(): ReadonlyArray<string> {
  const pattern = readTestFilePattern();
  return globSync("src/**/*.{ts,tsx}", { cwd: ROOT })
    .filter((file) => !pattern.test(file))
    .sort();
}

/** Lists the source files that the build writes a type file for. */
function listTypedSources(): ReadonlyArray<string> {
  const { config } = ts.readConfigFile(
    join(ROOT, "tsconfig.build.json"),
    ts.sys.readFile,
  );
  const { fileNames } = ts.parseJsonConfigFileContent(config, ts.sys, ROOT);
  return fileNames.map((file) => file.slice(ROOT.length + 1)).sort();
}

describe("the entry", () => {
  it("exports these values", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "AGGREGATION_FUNCTIONS",
      "ActionsCell",
      "ActionsCellItem",
      "ColumnMenuItems",
      "ColumnsPanelTrigger",
      "ComputedColumnsPanelTrigger",
      "DataTable",
      "DensityMenu",
      "ExportCsvTrigger",
      "ExportExcelTrigger",
      "ExportMenu",
      "ExportPrintTrigger",
      "FILTER_OPERATORS",
      "FORMULA_FUNCTIONS",
      "FilterPanelTrigger",
      "GROUPING_FIELD",
      "PivotPanelTrigger",
      "QuickFilter",
      "ROOT_ROW_ID",
      "RedoButton",
      "TableMessage",
      "Toolbar",
      "ToolbarButton",
      "UndoButton",
      "useDataTable",
      "useDataTableApiRef",
      "useDataTableValue",
    ]);
  });

  it("exports these types", () => {
    // The type-check fails if a name of `ExportedTypes` is gone. No type exists at run time.
    expectTypeOf<ExportedTypes["length"]>().toEqualTypeOf<212>();
  });
});

describe("package.json", () => {
  it("lets an app import these paths", () => {
    expect(Object.keys(packageJson.exports)).toEqual([
      ".",
      "./ActionsCell",
      "./ActionsCellItem",
      "./ColumnMenuItems",
      "./ColumnsPanelTrigger",
      "./ComputedColumnsPanelTrigger",
      "./DataTable",
      "./DensityMenu",
      "./ExportCsvTrigger",
      "./ExportExcelTrigger",
      "./ExportMenu",
      "./ExportPrintTrigger",
      "./FilterPanelTrigger",
      "./PivotPanelTrigger",
      "./QuickFilter",
      "./RedoButton",
      "./TableMessage",
      "./Toolbar",
      "./ToolbarButton",
      "./UndoButton",
      "./locales/*",
      "./styles.css",
    ]);
  });

  it.each(MODULE_PATHS)("has a source file for $path", ({ target }) => {
    const source = findSource(target.default);

    expect(source).not.toBeNull();
    expect(findSource(target.types)).toBe(source);
  });

  // A resolver takes the first condition that fits, and `default` always fits.
  it.each(
    Object.entries(packageJson.exports).filter(
      ([, target]) => typeof target !== "string",
    ),
  )("names the types of %s before the code", (_path, target) => {
    expect(Object.keys(target)).toEqual(["types", "default"]);
  });

  it("names the style sheet by its own path", () => {
    expect(packageJson.exports["./styles.css"]).toBe("./styles.css");
    expect(existsSync(join(ROOT, "styles.css"))).toBe(true);
  });

  it("has a locale for each file of the locales path", () => {
    expect(packageJson.exports["./locales/*"]).toEqual({
      types: "./dist/locales/*.d.ts",
      default: "./dist/locales/*.js",
    });
    const locales = listBuiltSources().filter((file) =>
      file.startsWith("src/locales/"),
    );
    expect(locales).toEqual([
      "src/locales/arabic.ts",
      "src/locales/filipino.ts",
      "src/locales/french.ts",
      "src/locales/german.ts",
      "src/locales/japanese.ts",
      "src/locales/spanish.ts",
    ]);
  });

  it("leaves React and Harmos UI to the app", () => {
    expect(Object.keys(packageJson.peerDependencies).sort()).toEqual([
      "@romardoinog/harmos-ui",
      "react",
      "react-dom",
    ]);
    expect(Object.keys(packageJson)).not.toContain("dependencies");
  });

  it("marks only the style sheets as files with side effects", () => {
    expect(packageJson.sideEffects).toEqual(["**/*.css"]);
  });

  it("publishes these files", () => {
    expect(packageJson.files).toEqual([
      "dist",
      "*.css",
      "AGENTS.md",
      "EXAMPLES.md",
      "llms.txt",
    ]);
  });
});

describe("the files that the build publishes", () => {
  it("hold no test", () => {
    const sources = listBuiltSources();

    expect(sources).toContain("src/index.ts");
    expect(sources.filter((file) => /test/i.test(file))).toEqual([]);
  });

  it("have a type file for each JavaScript file", () => {
    expect(listTypedSources()).toEqual(listBuiltSources());
  });

  it("hold each file that `exports` names", () => {
    const named = MODULE_PATHS.map(({ target }) => findSource(target.default));

    expect(listBuiltSources()).toEqual(expect.arrayContaining(named));
  });

  it("stand in these folders and files under `src`", () => {
    const places = listBuiltSources().map((file) => file.split("/")[1]);

    expect([...new Set(places)].sort()).toEqual([
      "DataTable.tsx",
      "components",
      "core",
      "features",
      "index.ts",
      "labels",
      "locales",
      "styles.ts",
      "types",
    ]);
  });
});

/** Every type that the entry exports. */
type ExportedTypes = [
  Entry.ActionsCellItemProps,
  Entry.ActionsCellProps,
  Entry.AggregationApi,
  Entry.AggregationColumn,
  Entry.AggregationEvents,
  Entry.AggregationFunction,
  Entry.AggregationInitialState,
  Entry.AggregationLookup,
  Entry.AggregationModel,
  Entry.AggregationPosition,
  Entry.AggregationProps,
  Entry.AggregationResult,
  Entry.AggregationState,
  Entry.AutosizeOptions,
  Entry.BuiltInFilterOperator,
  Entry.CellClassName,
  Entry.CellCoordinates,
  Entry.CellEvent<MouseEvent>,
  Entry.CellFilter,
  Entry.CellMode,
  Entry.CellModesModel,
  Entry.CellParams,
  Entry.CellSelectionModel,
  Entry.CellSpan,
  Entry.ClipboardPasteEnd,
  Entry.ClipboardPasteOptions,
  Entry.ColumnAlign,
  Entry.ColumnGroup,
  Entry.ColumnHeaderParams,
  Entry.ColumnOrderChange,
  Entry.ColumnState,
  Entry.ColumnType,
  Entry.ColumnVisibilityModel,
  Entry.ColumnsApi,
  Entry.ColumnsColumn,
  Entry.ColumnsEvents,
  Entry.ColumnsInitialState,
  Entry.ColumnsProps,
  Entry.ColumnsState,
  Entry.ComputedColumn,
  Entry.ComputedColumnIssue,
  Entry.ComputedColumnsApi,
  Entry.ComputedColumnsEvents,
  Entry.ComputedColumnsInitialState,
  Entry.ComputedColumnsModel,
  Entry.ComputedColumnsProps,
  Entry.ComputedColumnsState,
  Entry.CoreApi,
  Entry.CsvExportOptions,
  Entry.DataSource,
  Entry.DataSourceApi,
  Entry.DataSourceCache,
  Entry.DataSourceError,
  Entry.DataSourceProps,
  Entry.DataSourceState,
  Entry.DataTableApi,
  Entry.DataTableColumn,
  Entry.DataTableEvents,
  Entry.DataTableInitialState,
  Entry.DataTableLabels,
  Entry.DataTableProps,
  Entry.DataTableSlot,
  Entry.DataTableSlots,
  Entry.DataTableState,
  Entry.Density,
  Entry.DropPosition,
  Entry.EditCellParams,
  Entry.EditCellProps,
  Entry.EditMode,
  Entry.EditStartReason,
  Entry.EditStopReason,
  Entry.EditingApi,
  Entry.EditingColumn,
  Entry.EditingEvents,
  Entry.EditingProps,
  Entry.EditingState,
  Entry.EventHandler<null>,
  Entry.ExcelColumnStyle,
  Entry.ExcelExportOptions,
  Entry.ExcelExtraCell,
  Entry.ExportCsvTriggerProps,
  Entry.ExportExcelTriggerProps,
  Entry.ExportOptions,
  Entry.ExportPrintTriggerProps,
  Entry.ExportingApi,
  Entry.ExportingColumn,
  Entry.ExportingEvents,
  Entry.ExportingProps,
  Entry.FilterInputProps,
  Entry.FilterItem,
  Entry.FilterModel,
  Entry.FilterOperator,
  Entry.FilteredRowIds,
  Entry.FilteringApi,
  Entry.FilteringColumn,
  Entry.FilteringEvents,
  Entry.FilteringInitialState,
  Entry.FilteringProps,
  Entry.FilteringState,
  Entry.FocusApi,
  Entry.FocusEvents,
  Entry.FocusProps,
  Entry.FocusState,
  Entry.FocusTarget,
  Entry.FormulaArgument,
  Entry.FormulaContext,
  Entry.FormulaEngineStatus,
  Entry.FormulaError,
  Entry.FormulaErrorCode,
  Entry.FormulaErrorReason,
  Entry.FormulaFunction,
  Entry.FormulaRange,
  Entry.FormulaResult,
  Entry.FormulaScalar,
  Entry.FormulasApi,
  Entry.FormulasColumn,
  Entry.FormulasEvents,
  Entry.FormulasProps,
  Entry.FormulasState,
  Entry.GetRowsContext,
  Entry.GetRowsParams,
  Entry.GetRowsResponse,
  Entry.GroupingColumn,
  Entry.HeaderEvent<MouseEvent>,
  Entry.HistoryApi,
  Entry.HistoryEvents,
  Entry.HistoryProps,
  Entry.HistoryState,
  Entry.HistoryStep,
  Entry.ListViewColumn,
  Entry.LoadingVariant,
  Entry.LogicOperator,
  Entry.PaginationApi,
  Entry.PaginationEvents,
  Entry.PaginationInitialState,
  Entry.PaginationMeta,
  Entry.PaginationModel,
  Entry.PaginationProps,
  Entry.PaginationState,
  Entry.PanelName,
  Entry.PanelState,
  Entry.PinnedColumnsModel,
  Entry.PinnedRows,
  Entry.PinnedSide,
  Entry.PivotColumnOverrides,
  Entry.PivotModel,
  Entry.PivotingApi,
  Entry.PivotingColumn,
  Entry.PivotingEvents,
  Entry.PivotingInitialState,
  Entry.PivotingProps,
  Entry.PivotingState,
  Entry.PrintExportOptions,
  Entry.QuickFilterProps,
  Entry.RenderRange,
  Entry.RowClickParams,
  Entry.RowGroupingKey,
  Entry.RowGroupingModel,
  Entry.RowHeightParams,
  Entry.RowId,
  Entry.RowLayoutApi,
  Entry.RowLayoutEvents,
  Entry.RowLayoutInitialState,
  Entry.RowLayoutProps,
  Entry.RowLayoutState,
  Entry.RowModesModel,
  Entry.RowNode,
  Entry.RowNodeType,
  Entry.RowOrderChange,
  Entry.RowParams,
  Entry.RowPlaceParams,
  Entry.RowReorderContext,
  Entry.RowReplacement,
  Entry.RowSelectionModel,
  Entry.RowSelectionPropagation,
  Entry.RowTree,
  Entry.RowUpdate,
  Entry.RowsApi,
  Entry.RowsEvents,
  Entry.RowsProps,
  Entry.RowsState,
  Entry.SelectionApi,
  Entry.SelectionColumn,
  Entry.SelectionEvents,
  Entry.SelectionInitialState,
  Entry.SelectionProps,
  Entry.SelectionState,
  Entry.ServerBranch,
  Entry.ServerPivotColumn,
  Entry.SortComparator,
  Entry.SortDirection,
  Entry.SortItem,
  Entry.SortModel,
  Entry.SortingApi,
  Entry.SortingColumn,
  Entry.SortingEvents,
  Entry.SortingInitialState,
  Entry.SortingProps,
  Entry.SortingState,
  Entry.SpanLookup,
  Entry.TabNavigation,
  Entry.TableDomEvent,
  Entry.TableMessageProps,
  Entry.ToolbarButtonProps,
  Entry.ToolbarProps,
  Entry.TreeApi,
  Entry.TreeColumn,
  Entry.TreeEvents,
  Entry.TreeInitialState,
  Entry.TreeProps,
  Entry.TreeState,
  Entry.ValueOption,
];
