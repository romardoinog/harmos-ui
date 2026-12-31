import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import selectHasFilterRow from "../../core/utils/select-has-filter-row";
import showsCards from "../../core/utils/shows-cards";
import selectGroupLevels from "../../features/columns/utils/select-group-levels";
import { DENSITY_FACTORS } from "../../features/row-layout/constants";
import { getTopSpace } from "../../features/row-layout/utils/edge-spaces";

const DEFAULT_HEADER_HEIGHT = 44;

/** The rows of titles and their heights in pixels, after the density. */
export interface HeadSizes {
  /** The number of rows with group titles above the column titles. It is 0 in cards. */
  groupLevels: number;
  groupHeight: number;
  /** 0 in cards, which have no column titles. */
  titleHeight: number;
  /** What the first row of titles is higher, to stay clear of the round corners of the frame. */
  topSpace: number;
  /** 0 without a row of header filters. */
  filterHeight: number;
  totalHeight: number;
  /** How many rows the titles count for `aria-rowindex`. */
  rowCount: number;
}

/**
 * Returns the sizes of the titles. Cards have at most the row of filters, and the list view has
 * nothing above its rows.
 */
export const selectHeadSizes = createSelector(
  (table: Table) => {
    const props = table.store.getProps();
    return {
      isListView: props.listView === true,
      isCards: showsCards(table),
      groupLevels: selectGroupLevels(table),
      columnHeaderHeight: props.columnHeaderHeight ?? DEFAULT_HEADER_HEIGHT,
      columnGroupHeaderHeight: props.columnGroupHeaderHeight,
      headerFilterHeight: props.headerFilterHeight,
      hasFilters: selectHasFilterRow(table),
      factor: DENSITY_FACTORS[table.api.getDensity()],
      topSpace: getTopSpace(table),
    };
  },
  ({
    columnHeaderHeight,
    factor,
    groupLevels,
    isCards,
    topSpace,
    ...input
  }): HeadSizes => {
    const { columnGroupHeaderHeight = columnHeaderHeight } = input;
    const { headerFilterHeight = columnHeaderHeight, hasFilters } = input;
    const groupHeight = Math.round(columnGroupHeaderHeight * factor);
    const titleHeight = isCards ? 0 : Math.round(columnHeaderHeight * factor);
    const filterHeight = hasFilters
      ? Math.round(headerFilterHeight * factor)
      : 0;
    const height =
      topSpace + groupLevels * groupHeight + titleHeight + filterHeight;
    const rowCount = groupLevels + (isCards ? 0 : 1) + (hasFilters ? 1 : 0);
    return {
      groupLevels,
      groupHeight,
      titleHeight,
      topSpace,
      filterHeight,
      totalHeight: input.isListView ? 0 : height,
      rowCount: input.isListView ? 0 : rowCount,
    };
  },
);

/** Returns the rows of titles and their heights, for a part that draws one of them. */
export function useHeadSizes(): HeadSizes {
  return useTableValue(selectHeadSizes);
}
