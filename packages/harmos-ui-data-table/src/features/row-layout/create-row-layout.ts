import createModel from "../../core/create-model";
import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { type RowLayoutApi, type RowLayoutState } from "./types";
import createDetailPanels from "./utils/create-detail-panels";
import { moveRow, moveRowToIndex } from "./utils/move-row";
import moveRowByKey from "./utils/move-row-by-key";
import observeViewport from "./utils/observe-viewport";
import { scrollToCell, scrollToPosition } from "./utils/scroll-table";
import selectRenderRange from "./utils/select-render-range";
import selectRowPositions from "./utils/select-row-positions";
import { resetRowSizes } from "./utils/select-row-sizes";

/** Returns the state of the row layout from the initial state. */
export function getRowLayoutInitialState(
  input: InitialStateInput,
): RowLayoutState {
  const { density, detailPanel, scroll } = input.initialState;
  return {
    density: density ?? "standard",
    detailPanelExpandedRowIds: new Set(detailPanel?.expandedRowIds ?? []),
    viewportWidth: 0,
    viewportHeight: 0,
    scrollTop: scroll?.top ?? 0,
    scrollStart: scroll?.start ?? 0,
    screenWindow: null,
    measuredRowHeights: new Map(),
    measuredPanelHeights: new Map(),
    rowDrag: null,
  };
}

function createDensityModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  return createModel(table, {
    readProp: () => getProps().density,
    readState: () => getState().density,
    writeState: (density) => setState({ density }),
    onChange: (density) => getProps().onDensityChange?.(density),
    event: { name: "densityChange", toParams: (density) => density },
  });
}

function createApi(table: Table): RowLayoutApi {
  const { getState, setState } = table.store;
  const density = createDensityModel(table);
  return {
    getDensity: density.get,
    setDensity: density.set,
    resetRowHeights() {
      resetRowSizes(table);
      setState({
        measuredRowHeights: new Map(),
        measuredPanelHeights: new Map(),
      });
    },
    ...createDetailPanels(table),
    setRowIndex: (id, targetIndex) => moveRowToIndex(table, id, targetIndex),
    setRowPosition: (sourceId, targetId, position) =>
      moveRow(table, sourceId, targetId, position),
    scrollToIndexes: (indexes) => scrollToCell(table, indexes),
    scroll: (position) => scrollToPosition(table, position),
    getScrollPosition: () => ({
      top: getState().scrollTop,
      start: getState().scrollStart,
    }),
    getRenderRange: () => table.selectors.renderRange(),
  };
}

/** Reports the rendered rows and columns each time that they change. */
function reportRenderRange(table: Table) {
  let last = table.selectors.renderRange();
  return table.store.subscribe(() => {
    const range = table.selectors.renderRange();
    if (Object.is(range, last)) return;
    last = range;
    table.events.publish("renderRangeChange", range);
  });
}

/** Creates the layout of the rows: heights, panels, scroll, rendered part and row order. */
export default function createRowLayout(
  table: Table,
): FeaturePart<RowLayoutApi, "rowPositions" | "renderRange"> {
  table.events.subscribe("cellKeyDown", ({ params, event }) =>
    moveRowByKey(table, params, event),
  );
  return {
    api: createApi(table),
    selectors: {
      rowPositions: () => selectRowPositions(table),
      renderRange: () => selectRenderRange(table),
    },
    start() {
      const stopReport = reportRenderRange(table);
      const stopObserver = observeViewport(table);
      return () => {
        stopReport();
        stopObserver();
      };
    },
  };
}
