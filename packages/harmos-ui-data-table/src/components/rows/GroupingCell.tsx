import Button from "@romardoinog/harmos-ui/Button";
import CircularProgress from "@romardoinog/harmos-ui/CircularProgress";

import { useTable, useTableValue } from "../../core/table-context";
import { TEXT_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { type RowNode } from "../../features/rows/types";
import { GROUPING_FIELD } from "../../features/tree/types";
import { type CellParams } from "../../types/column";
import CellButton from "../cells/CellButton";
import useLabels from "../shell/use-labels";
import canToggleGroup, { isColumnOfGroup } from "./can-toggle-group";
import getDescendantCount from "./get-descendant-count";
import retryRows from "./retry-rows";

import { ChevronRightIcon } from "@romardoinog/harmos-ui/icons";

/** How far each level of the tree stands from the one above it, in pixels. */
export const LEVEL_INDENT = 16;

interface GroupToggleProps {
  node: RowNode;
  tabIndex: 0 | -1;
}

/** The button that shows and hides the rows of a group. A circle covers it while they load. */
function GroupToggle({ node: { id }, tabIndex }: GroupToggleProps) {
  const { api } = useTable();
  const { expandGroup, collapseGroup, loading } = useLabels();
  const isExpanded = useTableValue((table) => table.api.isRowExpanded(id));
  const isLoading = useTableValue(({ store }) =>
    store.getState().loadingBranches.has(id),
  );
  let iconClass = "rtl:-scale-x-100";
  if (isExpanded) iconClass = "rotate-90";
  if (isLoading) iconClass = "invisible";
  return (
    <span className="relative inline-flex shrink-0">
      <CellButton
        aria-label={isExpanded ? collapseGroup : expandGroup}
        aria-expanded={isExpanded}
        tabIndex={tabIndex}
        // Narrow, so the arrow stands under the title of the column. The cell cuts a negative margin.
        // The smaller corner keeps it from looking like a pill.
        className="pointer-fine:w-6 pointer-fine:rounded-lg"
        onClick={() => api.setRowChildrenExpansion(id, !isExpanded)}
      >
        <ChevronRightIcon
          className={`transition-transform motion-reduce:transition-none ${iconClass}`}
        />
      </CellButton>
      {/* The button stays under the circle, so it keeps the focus and can still close the group. */}
      {isLoading ? (
        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <CircularProgress size={16} aria-label={loading} />
        </span>
      ) : null}
    </span>
  );
}

/** Says that the rows of a group did not load, with a button that asks for them again. */
function GroupError({ node: { id }, tabIndex }: GroupToggleProps) {
  const table = useTable();
  const { loadError, retry } = useLabels();
  return (
    <>
      {/* This text gets only the room that the name of the group leaves in a narrow column. */}
      <span className="min-w-0 flex-1 truncate text-stop">{loadError}</span>
      <Button
        variant="text"
        size="small"
        title={loadError}
        tabIndex={tabIndex}
        className="shrink-0 px-1.5 focus-visible:-outline-offset-(--focus-width)"
        onClick={(event) => {
          event.stopPropagation();
          // The button goes away now. Its cell hands the focus on to the toggle of the group.
          event.currentTarget
            .closest<HTMLElement>('[role="gridcell"]')
            ?.focus({ preventScroll: true });
          retryRows(table, id);
        }}
      >
        {retry}
      </Button>
    </>
  );
}

/** The key of a group, the name of a tree row, or the leaf value of a row in a group. */
function GroupText({ params }: { params: CellParams }) {
  const { colDef, formattedValue, rowNode } = params;
  // A total has no row of the app, so `renderCell` cannot draw it.
  const renderCell = rowNode.type === "footer" ? null : colDef.renderCell;
  if (renderCell != null) {
    return <span className="min-w-0 truncate">{renderCell(params)}</span>;
  }
  return (
    <span {...{ [TEXT_ATTRIBUTE]: "" }} className="min-w-0 truncate">
      {formattedValue}
    </span>
  );
}

/** The cell of the column with the groups or the tree. */
export default function GroupingCell({ params }: { params: CellParams }) {
  const { colDef, field, rowNode, tabIndex } = params;
  const isSingle = field === GROUPING_FIELD;
  const isOwnColumn = isColumnOfGroup(field, rowNode);
  const isExpandable = useTableValue((table) =>
    canToggleGroup(table, rowNode, field),
  );
  const count = useTableValue((table) => getDescendantCount(table, rowNode));
  const hasError =
    useTableValue(({ store }) =>
      store.getState().branchErrors.has(rowNode.id),
    ) && isOwnColumn;
  // Only the grouping columns have the key, so the type of a normal column does not name it.
  const isCountHidden =
    "hideDescendantCount" in colDef && colDef.hideDescendantCount === true;
  // The error takes the place of the count, so the name keeps its room in a narrow column.
  const hasCount = isOwnColumn && count > 0 && !isCountHidden && !hasError;

  const level = isSingle ? Math.max(0, rowNode.depth) : 0;
  return (
    <span
      className="inline-flex max-w-full items-center gap-1 align-middle"
      style={{ paddingInlineStart: level * LEVEL_INDENT }}
    >
      {isExpandable ? <GroupToggle node={rowNode} tabIndex={tabIndex} /> : null}
      {/* Keeps the text of a row without children in line with its neighbours. */}
      {isSingle && !isExpandable ? (
        <span className="w-6 shrink-0 pointer-coarse:w-8" />
      ) : null}
      <GroupText params={params} />
      {hasCount ? (
        <span className="shrink-0 text-muted tabular-nums">({count})</span>
      ) : null}
      {hasError ? <GroupError node={rowNode} tabIndex={tabIndex} /> : null}
    </span>
  );
}
