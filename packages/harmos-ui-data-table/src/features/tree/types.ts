import { type ColumnState, type DataTableColumn } from "../../types/column";
import { type RowGroupingKey, type RowId, type RowNode } from "../rows/types";

/** The field of the column that shows the tree or the groups. */
export const GROUPING_FIELD = "__group__";

/** The fields that make the groups. The first one is the outer group. */
export type RowGroupingModel = ReadonlyArray<string>;

/** Changes to the column that shows the groups. */
export interface GroupingColumn<Row extends object = object>
  extends Omit<Partial<DataTableColumn<Row>>, "field" | "type" | "editable"> {
  /**
   * The column whose value a row shows inside its group. Without it, the cell of a row is empty, and
   * in tree data it shows the last part of the path.
   */
  leafField?: string;
  /**
   * The grouping field that decides how the column sorts and filters. Default: `leafField`, else the
   * first field.
   */
  mainGroupingCriteria?: string;
  /** Shows no number of rows behind the name of a group. Default false. */
  hideDescendantCount?: boolean;
}

/** The settings of a column about the row grouping. */
export interface TreeColumn<Row extends object = object> {
  /** Whether a person can group by the column. The model still can. Default true. */
  groupable?: boolean;
  /**
   * Returns the key of the group. Null leaves the row outside of the groups. `value` is
   * `row[field]`, also with a `valueGetter`.
   */
  groupingValueGetter?(
    value: unknown,
    row: Row,
    column: ColumnState<Row>,
  ): RowGroupingKey;
  /**
   * Returns the row with another group key, for a row that moves to another group. Without it, the
   * table writes the key into `row[field]`. If the key is not the value of `row[field]`, no row can
   * move to another group without this function. This holds for a column with a `valueGetter` or a
   * `groupingValueGetter`, and for a cell with a list or an object.
   */
  groupingValueSetter?(key: RowGroupingKey, row: Row): Row;
}

/** The props of a `DataTable` about tree data and the row grouping. */
export interface TreeProps<Row extends object = object> {
  /**
   * Shows the rows as a tree. It needs `getTreeDataPath`, or a `dataSource` with `getGroupKey` and
   * `getChildrenCount`. Default false.
   */
  treeData?: boolean;
  /** Returns the path from the root to the row, for example `["Asia", "Philippines"]`. */
  getTreeDataPath?(row: Row): ReadonlyArray<string>;
  /** Returns the row with a new path. A row needs it to move to another parent. */
  setTreeDataPath?(path: ReadonlyArray<string>, row: Row): Row;
  /** Changes to the column that shows the groups. It has no effect while a pivot is active. */
  groupingColDef?:
    | GroupingColumn<Row>
    | ((params: {
        fields: ReadonlyArray<string>;
      }) => GroupingColumn<Row> | null);
  /** The levels that start open. -1 opens all of them. Default 0. */
  defaultGroupingExpansionDepth?: number;
  /** Whether a group starts open. It wins over `defaultGroupingExpansionDepth`. */
  isGroupExpandedByDefault?(node: RowNode): boolean;
  /** Filters only the top level. Default false. */
  disableChildrenFiltering?: boolean;
  /** Sorts only the top level. Default false. */
  disableChildrenSorting?: boolean;
  /**
   * The fields that make the groups, if the app keeps them. Change them in
   * `onRowGroupingModelChange`. They have no effect with `treeData`.
   */
  rowGroupingModel?: RowGroupingModel;
  /** Runs when a person or a method changes the fields that make the groups. */
  onRowGroupingModelChange?(model: RowGroupingModel): void;
  /** One column for all levels, or one per level. Default `single`. */
  rowGroupingColumnMode?: "single" | "multiple";
  /** Takes the group items out of the column menu. The model still counts. Default false. */
  disableRowGrouping?: boolean;
}

/** The part of the state about the groups. */
export interface TreeState {
  /** The fields that make the groups. It does not follow the `rowGroupingModel` prop. */
  rowGroupingModel: RowGroupingModel;
  /** The groups that a person or the app opened or closed. The others follow the default. */
  expansion: ReadonlyMap<RowId, boolean>;
}

/** The grouping part of `initialState`. */
export interface TreeInitialState {
  /** `model` holds the fields that make the groups. The first one is the outer group. Default: none. */
  rowGrouping?: { model?: RowGroupingModel };
}

/**
 * The methods about tree data and the row grouping. While a pivot is active, its rows make the
 * groups, and a change of the grouping model counts after the pivot ends.
 */
export interface TreeApi {
  /** Whether a row shows its children. False for a row without children. */
  isRowExpanded(id: RowId): boolean;
  /** Opens or closes a row. It does nothing for a row that cannot have children. */
  setRowChildrenExpansion(id: RowId, isExpanded: boolean): void;
  /** Opens every row that can have children. */
  expandAllRows(): void;
  /** Closes every open row. */
  collapseAllRows(): void;
  /** Returns the fields that make the groups. While a pivot is active, they are its row fields. */
  getRowGroupingModel(): RowGroupingModel;
  /** Replaces the fields that make the groups. */
  setRowGroupingModel(model: RowGroupingModel): void;
  /**
   * Adds a level at `index`, or as the innermost one without it. It does nothing if the field makes
   * groups already.
   */
  addRowGroupingCriteria(field: string, index?: number): void;
  /** Removes a level. It does nothing if the field makes no groups. */
  removeRowGroupingCriteria(field: string): void;
  /** Moves a level to another index. It does nothing if the field makes no groups. */
  setRowGroupingCriteriaIndex(field: string, targetIndex: number): void;
  /** The ids of the rows of the app under a group, on every level. */
  getRowGroupChildren(params: {
    groupId: RowId;
    /** Returns the rows in the order that the table shows, level by level. Default false. */
    applySorting?: boolean;
    /** Leaves out the rows that the filter hides. Default false. */
    applyFiltering?: boolean;
  }): ReadonlyArray<RowId>;
}

/** The events about the groups. */
export interface TreeEvents {
  /** Other fields make the groups. */
  rowGroupingModelChange: RowGroupingModel;
  /** A row opened or closed. A method that changes several rows sends one event per row. */
  rowExpansionChange: { node: RowNode; isExpanded: boolean };
}
