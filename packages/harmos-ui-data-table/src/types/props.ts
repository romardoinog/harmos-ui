import { type ComponentType, type ReactNode, type RefObject } from "react";
import { type SlotClasses } from "@romardoinog/harmos-ui/types";

import { type AggregationProps } from "../features/aggregation/types";
import { type ColumnsProps } from "../features/columns/types";
import { type ComputedColumnsProps } from "../features/computed-columns/types";
import { type DataSourceProps } from "../features/data-source/types";
import { type EditingProps } from "../features/editing/types";
import { type ExportingProps } from "../features/exporting/types";
import { type FilteringProps } from "../features/filtering/types";
import { type FocusProps } from "../features/focus/types";
import { type FormulasProps } from "../features/formulas/types";
import { type HistoryProps } from "../features/history/types";
import { type PaginationProps } from "../features/pagination/types";
import { type PivotingProps } from "../features/pivoting/types";
import { type RowLayoutProps } from "../features/row-layout/types";
import { type RowsProps } from "../features/rows/types";
import { type SelectionProps } from "../features/selection/types";
import { type SortingProps } from "../features/sorting/types";
import { type TreeProps } from "../features/tree/types";
import { type DataTableApi } from "./api";
import { type DataTableColumn } from "./column";
import { type DataTableLabels } from "./labels";
import { type DataTableInitialState, type DataTableState } from "./state";

/** The inner parts of a `DataTable` that take classes. */
export type DataTableSlot =
  | "root"
  | "toolbar"
  | "frame"
  | "table"
  | "head"
  | "headRow"
  | "headCell"
  | "body"
  | "row"
  | "cell"
  | "cellLabel"
  | "detailPanel"
  | "empty"
  | "footer";

/** The parts of a table that an app can replace. A part reads the table with `useDataTable`. */
export interface DataTableSlots {
  /** The toolbar above the table. It shows only with `showToolbar`. */
  toolbar?: ComponentType;
  /** The footer below the table. It does not show with `hideFooter`. */
  footer?: ComponentType;
  /** Shown if the table has no rows. */
  noRowsOverlay?: ComponentType;
  /** Shown if the search or a filter hides every row. */
  noResultsOverlay?: ComponentType;
  /** Shown if no column of the app is visible. */
  noColumnsOverlay?: ComponentType;
  /** Shown if the pivot is active and has no fields that make rows. */
  emptyPivotOverlay?: ComponentType;
  /** Shown while the rows load. It replaces `loadingVariant` and `loadingVariantWithoutRows`. */
  loadingOverlay?: ComponentType;
  /**
   * The content of the menu of a column. It receives the field. `ColumnMenuItems` shows the items
   * of the table.
   */
  columnMenu?: ComponentType<{ field: string }>;
  /** The content of the columns panel. It does not show with `disableColumnSelector`. */
  columnsPanel?: ComponentType;
  /** The content of the filter panel. It does not show with `disableColumnFilter`. */
  filterPanel?: ComponentType;
  /** The content of the pivot panel. It does not show with `disablePivoting`. */
  pivotPanel?: ComponentType;
}

/**
 * The props of `DataTable`. Each `…Model` prop is optional: without it, the table keeps that
 * state itself. The callback runs in both cases.
 */
export interface DataTableProps<Row extends object = object>
  extends RowsProps<Row>,
    ColumnsProps<Row>,
    SortingProps,
    FilteringProps,
    PaginationProps,
    RowLayoutProps<Row>,
    SelectionProps<Row>,
    EditingProps<Row>,
    TreeProps<Row>,
    AggregationProps<Row>,
    PivotingProps<Row>,
    DataSourceProps<Row>,
    ExportingProps,
    HistoryProps,
    FormulasProps,
    ComputedColumnsProps<Row>,
    FocusProps<Row> {
  /** The name of the table for a screen reader. */
  label: string;
  /** Keep the same array until the columns change. */
  columns: ReadonlyArray<DataTableColumn<Row>>;
  /** The state at the start. The table reads it once, and a `…Model` prop wins over its part. */
  initialState?: DataTableInitialState;
  /** Runs after each change of the state, also for a scroll or a move of the focus. */
  onStateChange?(state: DataTableState): void;
  /** Gives the app the methods of the table. Create it with `useDataTableApiRef`. */
  apiRef?: RefObject<DataTableApi<Row> | null>;
  /** Shows the search box and the buttons of the panels and the export. Default false. */
  showToolbar?: boolean;
  /**
   * Shown between the buttons of the toolbar and the search, for example an "Add" button. In a table
   * with columns that is narrower than 672 pixels, it has its own line at the end. In a table narrower
   * than 480 pixels that shows cards or the list view, it stands in the popover of the "More actions"
   * button. It has no effect without `showToolbar`, or with an own `slots.toolbar`.
   */
  toolbarActions?: ReactNode;
  /** Replaces whole parts. Keep the components outside of the render, or they start again. */
  slots?: DataTableSlots;
  /**
   * Other texts than the English ones. Set them once for every table in the theme. A text of the
   * table wins over the one of the theme. The built-in messages about an error in a formula follow
   * the language of the table through `formulaErrorText`, and a text of the app shows as written.
   * The descriptions of the built-in functions stay English, unless `formulaFunctions` replaces them.
   */
  localeText?: Partial<DataTableLabels>;
  /** Classes for the outer element. */
  className?: string;
  /** Classes for the inner parts, by name. They win over the classes of the theme. */
  classes?: SlotClasses<DataTableSlot>;
}
