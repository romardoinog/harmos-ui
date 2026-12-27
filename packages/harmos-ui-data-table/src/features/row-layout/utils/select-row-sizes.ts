import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import showsCards from "../../../core/utils/shows-cards";
import { type RowId } from "../../rows/types";
import { DEFAULT_ROW_HEIGHT, DENSITY_FACTORS } from "../constants";
import { type RowLayoutProps } from "../types";

/** The free space above and below a row, in pixels. */
export interface RowSpacing {
  top: number;
  bottom: number;
}

/** What the app says about the size of each row of the page, before a measurement. */
export interface RowSizes {
  /** Without the spacing and the detail panel. The height of an `auto` row is an estimate. */
  heights: ReadonlyArray<number>;
  /** The rows that take the height of their content. */
  autoIds: ReadonlySet<RowId>;
  /** By the index of the row. Null without `getRowSpacing`. */
  spacings: ReadonlyArray<RowSpacing> | null;
}

/** What decides the size of every row. */
export interface RowSizing
  extends Pick<
    RowLayoutProps,
    "getRowHeight" | "getEstimatedRowHeight" | "getRowSpacing"
  > {
  rows: ReadonlyMap<RowId, object>;
  densityFactor: number;
  /** The height of a row without its own one, in pixels. For a card, it is an estimate. */
  defaultHeight: number;
  isCards: boolean;
  /** Another object after each `resetRowHeights`. Null before the first one. */
  resetToken: object | null;
}

const NO_SPACING: RowSpacing = { top: 0, bottom: 0 };

// A new object makes the selector ask `getRowHeight` again.
const resetTokens = new WeakMap<Table, object>();

/** Forgets the results of `getRowHeight` and of the other callbacks about the size of a row. */
export function resetRowSizes(table: Table): void {
  resetTokens.set(table, {});
}

/** Reads what decides the size of the rows from the state and the props. */
export function readRowSizing(table: Table): RowSizing {
  const { selectors, store } = table;
  const props = store.getProps();
  const densityFactor = DENSITY_FACTORS[table.api.getDensity()];
  const isCards = showsCards(table);
  let defaultHeight = Math.round(
    (props.rowHeight ?? DEFAULT_ROW_HEIGHT) * densityFactor,
  );
  // A card shows its cells one under the other.
  if (isCards) {
    defaultHeight *= Math.max(1, selectors.columns().visibleFields.length);
  }
  return {
    rows: selectors.sourceRows(),
    densityFactor,
    defaultHeight,
    isCards,
    getRowHeight: props.getRowHeight,
    getEstimatedRowHeight: props.getEstimatedRowHeight,
    getRowSpacing: props.getRowSpacing,
    resetToken: resetTokens.get(table) ?? null,
  };
}

/** Returns the height of a row without its spacing. The height of an `auto` row is an estimate. */
export function getOwnHeight(
  sizing: RowSizing,
  id: RowId,
): { height: number; isAuto: boolean } {
  const { defaultHeight, densityFactor, getRowHeight } = sizing;
  if (sizing.isCards) return { height: defaultHeight, isAuto: true };
  // A group, a footer and a skeleton have no row of the app to ask for.
  const row = getRowHeight == null ? null : (sizing.rows.get(id) ?? null);
  if (row == null) return { height: defaultHeight, isAuto: false };
  const height = getRowHeight?.({ id, row, densityFactor }) ?? defaultHeight;
  if (height !== "auto") return { height, isAuto: false };
  const estimate = sizing.getEstimatedRowHeight?.({ id, row, densityFactor });
  return { height: estimate ?? defaultHeight, isAuto: true };
}

/** Returns the free space around a row at a place of a page. */
export function getOwnSpacing(
  { rows, getRowSpacing }: RowSizing,
  id: RowId,
  { index, isLast }: { index: number; isLast: boolean },
): RowSpacing {
  const row = getRowSpacing == null ? null : (rows.get(id) ?? null);
  if (getRowSpacing == null || row == null) return NO_SPACING;
  const { top = 0, bottom = 0 } = getRowSpacing({
    id,
    row,
    indexRelativeToCurrentPage: index,
    isFirstVisible: index === 0,
    isLastVisible: isLast,
  });
  return { top, bottom };
}

/**
 * Returns the sizes of the rows of the page. It runs the callbacks of the app once per row, and a
 * scroll or a measurement does not run them again.
 */
const selectRowSizes = createSelector(
  (table: Table) => ({
    ids: table.selectors.pageRowIds(),
    ...readRowSizing(table),
  }),
  ({ ids, ...sizing }): RowSizes => {
    const heights: Array<number> = [];
    const autoIds = new Set<RowId>();
    const spacings: Array<RowSpacing> | null =
      sizing.getRowSpacing == null ? null : [];
    for (let index = 0, len = ids.length; index < len; index++) {
      const id = ids[index];
      if (id === undefined) continue;
      const { height, isAuto } = getOwnHeight(sizing, id);
      heights.push(height);
      if (isAuto) autoIds.add(id);
      const isLast = index === len - 1;
      spacings?.push(getOwnSpacing(sizing, id, { index, isLast }));
    }
    return { heights, autoIds, spacings };
  },
);

export default selectRowSizes;
