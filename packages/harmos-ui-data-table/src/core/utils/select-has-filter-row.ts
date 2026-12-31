import createSelector from "../create-selector";
import { type Table } from "../table";
import isTitleDrawn from "./is-title-drawn";
import showsCards from "./shows-cards";

function hasFilterRow(table: Table): boolean {
  if (table.store.getProps().headerFilters !== true) return false;
  // In the table layout, the empty cells of the row carry the lines of the columns.
  if (!showsCards(table)) return true;
  for (const field of table.selectors.columns().visibleFields) {
    if (isTitleDrawn(table, { kind: "headerFilter", field })) return true;
  }
  return false;
}

/**
 * Whether the titles have a row of header filters. Cards leave the row out if no shown column has
 * a filter, so it takes no space and no `aria-rowindex`.
 */
const selectHasFilterRow = createSelector(
  // `renderHeaderFilter` can read any state through `api`, so each new state asks the columns again.
  (table: Table) => ({ hasRow: hasFilterRow(table) }),
  ({ hasRow }) => hasRow,
);

export default selectHasFilterRow;
