import { type Table } from "../../core/table";
import {
  changeHeights,
  createResizeObserver,
} from "../../core/utils/observe-resize";
import { type RowLayoutState } from "../../features/row-layout/types";
import { addMeasuredHeights } from "../../features/row-layout/utils/measured-heights";
import { keepTopRow } from "../../features/row-layout/utils/scroll-table";
import { type RowId } from "../../features/rows/types";

type MeasuredHeights = Pick<
  RowLayoutState,
  "measuredRowHeights" | "measuredPanelHeights"
>;

/** What the content of an element decides: the height of a row, or of its open detail panel. */
export type MeasuredPart = keyof MeasuredHeights;

/** Watches an element and stores its height. Returns the function that ends it. */
export type ObserveHeight = (
  element: HTMLElement,
  id: RowId,
  part: MeasuredPart,
) => () => void;

/** The heights of the rows, cards and panels that their content decides. */
export interface HeightObserver {
  observe: ObserveHeight;
  /** Reads the heights at once. After a render, the rows then find their place before the paint. */
  measure: () => void;
}

/** A smaller difference comes from the rounding of the browser. */
const SMALLEST_CHANGE = 0.5;

const NO_OBSERVER: HeightObserver = {
  observe: () => () => {},
  measure: () => {},
};

type Targets = Map<Element, { id: RowId; part: MeasuredPart }>;

/** Stores the waiting heights together, so the table draws once for them, and empties the list. */
function storeHeights(
  table: Table,
  targets: Targets,
  waiting: Map<Element, number>,
) {
  const { store } = table;
  const rowHeights = new Map<RowId, number>();
  const panelHeights = new Map<RowId, number>();
  for (const [element, height] of waiting) {
    const target = targets.get(element) ?? null;
    if (target == null) continue;
    const isRow = target.part === "measuredRowHeights";
    (isRow ? rowHeights : panelHeights).set(target.id, height);
  }
  // First, because the new state measures again and can add a height.
  waiting.clear();
  const { measuredRowHeights, measuredPanelHeights } = store.getState();
  const heights: MeasuredHeights = {
    measuredRowHeights: addMeasuredHeights(measuredRowHeights, rowHeights),
    measuredPanelHeights: addMeasuredHeights(
      measuredPanelHeights,
      panelHeights,
    ),
  };
  keepTopRow(table, () => store.setState(heights));
}

/** Creates the one observer behind the rows, cards and panels with the height of their content. */
export default function createHeightObserver(table: Table): HeightObserver {
  if (typeof ResizeObserver === "undefined") return NO_OBSERVER;
  const { store } = table;
  const targets: Targets = new Map();
  const waiting = new Map<Element, number>();
  let known: MeasuredHeights = store.getState();
  let unsubscribe: (() => void) | null = null;

  function addHeight(element: Element, height: number) {
    const target = targets.get(element) ?? null;
    // An element without a height is hidden, for example in a closed tab.
    if (target == null || !(height > 0)) return;
    const stored = store.getState()[target.part].get(target.id) ?? null;
    const last = waiting.get(element) ?? stored;
    if (last != null && Math.abs(last - height) < SMALLEST_CHANGE) return;
    if (waiting.size === 0) {
      changeHeights(() => storeHeights(table, targets, waiting));
    }
    waiting.set(element, height);
  }

  const observer = createResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) {
      addHeight(target, borderBoxSize[0]?.blockSize ?? 0);
    }
  });

  function measure() {
    for (const element of targets.keys()) {
      // Like the observer, and not like `getBoundingClientRect`, it leaves out a `transform`.
      addHeight(element, Number.parseFloat(getComputedStyle(element).height));
    }
  }

  /** `resetRowHeights` empties the state, but an element of the same size reports nothing. */
  function measureForgotten() {
    const state = store.getState();
    const isSame =
      state.measuredRowHeights === known.measuredRowHeights &&
      state.measuredPanelHeights === known.measuredPanelHeights;
    known = state;
    if (!isSame) measure();
  }

  return {
    observe(element, id, part) {
      targets.set(element, { id, part });
      observer.observe(element);
      unsubscribe ??= store.subscribe(measureForgotten);
      return () => {
        targets.delete(element);
        observer.unobserve(element);
        if (targets.size > 0) return;
        unsubscribe?.();
        unsubscribe = null;
      };
    },
    measure,
  };
}
