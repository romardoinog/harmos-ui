import createSelector, { type LastRun } from "../../../core/create-selector";
import { type RowPositions, type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { DEFAULT_PANEL_HEIGHT } from "../constants";
import { getEndSpace } from "./edge-spaces";
import hasDetailPanel from "./has-detail-panel";
import { listChangedHeights } from "./measured-heights";
import selectRowSizes, { type RowSizes } from "./select-row-sizes";

const NO_IDS: ReadonlySet<RowId> = new Set();

/** Returns the height of each open detail panel. */
export const selectPanelHeights = createSelector(
  (table: Table) => {
    const { getDetailPanelContent, getDetailPanelHeight } =
      table.store.getProps();
    const hasPanels = getDetailPanelContent != null;
    return {
      getDetailPanelContent,
      getDetailPanelHeight,
      expandedIds: hasPanels ? table.api.getExpandedDetailPanels() : NO_IDS,
      rows: table.selectors.sourceRows(),
      measuredHeights: table.store.getState().measuredPanelHeights,
    };
  },
  ({ expandedIds, rows, measuredHeights, getDetailPanelHeight }, table) => {
    const heights = new Map<RowId, number>();
    for (const id of expandedIds) {
      const row = rows.get(id) ?? null;
      if (row == null || !hasDetailPanel(table, id)) continue;
      let height =
        getDetailPanelHeight?.({ id, row, api: table.api }) ??
        DEFAULT_PANEL_HEIGHT;
      if (height === "auto") {
        height = measuredHeights.get(id) ?? DEFAULT_PANEL_HEIGHT;
      }
      heights.set(id, height);
    }
    return heights;
  },
);

interface PositionInput {
  ids: ReadonlyArray<RowId>;
  sizes: RowSizes;
  panelHeights: ReadonlyMap<RowId, number>;
  /** Null if no row takes the height of its content. */
  measuredHeights: ReadonlyMap<RowId, number> | null;
  endSpace: number;
}

/** Returns the height of a row with its spacing and its detail panel. */
function getFullHeight(
  { ids, sizes, panelHeights, measuredHeights, endSpace }: PositionInput,
  id: RowId,
  index: number,
): number {
  let height = sizes.heights[index] ?? 0;
  if (index === ids.length - 1) height += endSpace;
  // A measured height has the space of the last row already.
  if (measuredHeights != null && sizes.autoIds.has(id)) {
    height = measuredHeights.get(id) ?? height;
  }
  const spacing = sizes.spacings?.[index] ?? null;
  if (spacing != null) height += spacing.top + spacing.bottom;
  if (panelHeights.size > 0) height += panelHeights.get(id) ?? 0;
  return height;
}

/** Returns the rows with another measured height or panel. Null if any row can have changed. */
function getChangedIds(
  last: PositionInput,
  input: PositionInput,
): Set<RowId> | null {
  const isSameLayout =
    last.ids === input.ids &&
    last.sizes === input.sizes &&
    last.endSpace === input.endSpace;
  if (!isSameLayout) return null;
  const changedIds = new Set<RowId>();
  if (last.measuredHeights != null && input.measuredHeights != null) {
    const rowIds = listChangedHeights(
      last.measuredHeights,
      input.measuredHeights,
    );
    if (rowIds == null) return null;
    for (const id of rowIds) changedIds.add(id);
  }
  if (last.panelHeights === input.panelHeights) return changedIds;
  for (const [id, height] of input.panelHeights) {
    if (last.panelHeights.get(id) !== height) changedIds.add(id);
  }
  for (const id of last.panelHeights.keys()) {
    if (!input.panelHeights.has(id)) changedIds.add(id);
  }
  return changedIds;
}

/** Changes the heights of a few rows, and moves only the rows below the first one of them. */
function updatePositions(
  input: PositionInput,
  changedIds: Set<RowId>,
  last: RowPositions,
): RowPositions {
  const { ids } = input;
  const heights = [...last.heights];
  let firstIndex: number | null = null;
  // It takes each found row out of the set, so the search ends at the last changed row.
  for (let i = 0, len = ids.length; i < len && changedIds.size > 0; i++) {
    const id = ids[i];
    if (id === undefined || !changedIds.delete(id)) continue;
    const height = getFullHeight(input, id, i);
    if (height === heights[i]) continue;
    heights[i] = height;
    firstIndex ??= i;
  }
  if (firstIndex == null) return last;
  const tops = [...last.tops];
  let totalHeight = tops[firstIndex] ?? 0;
  // The same sums as in a full run. Adding a difference to each place would round in another way.
  for (let i = firstIndex, len = heights.length; i < len; i++) {
    tops[i] = totalHeight;
    totalHeight += heights[i] ?? 0;
  }
  return { tops, heights, totalHeight };
}

function computePositions(
  input: PositionInput,
  _table: Table,
  last: LastRun<PositionInput, RowPositions> | null,
): RowPositions {
  const changedIds = last == null ? null : getChangedIds(last.input, input);
  if (last != null && changedIds != null) {
    return updatePositions(input, changedIds, last.result);
  }
  const { ids } = input;
  const tops: Array<number> = [];
  const heights: Array<number> = [];
  let totalHeight = 0;
  for (let index = 0, len = ids.length; index < len; index++) {
    const id = ids[index];
    if (id === undefined) continue;
    const height = getFullHeight(input, id, index);
    tops.push(totalHeight);
    heights.push(height);
    totalHeight += height;
  }
  return { tops, heights, totalHeight };
}

/**
 * Returns the place of each row of the page. The place of a row needs the heights of all rows
 * above it, so this runs again after a change of a height, but never after a scroll. A change of a
 * few heights keeps the places above the first changed row.
 */
const selectRowPositions = createSelector((table: Table): PositionInput => {
  const sizes = selectRowSizes(table);
  const { measuredRowHeights } = table.store.getState();
  return {
    ids: table.selectors.pageRowIds(),
    sizes,
    panelHeights: selectPanelHeights(table),
    measuredHeights: sizes.autoIds.size > 0 ? measuredRowHeights : null,
    endSpace: getEndSpace(table),
  };
}, computePositions);

export default selectRowPositions;
