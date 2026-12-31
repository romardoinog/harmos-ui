import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import showsCards from "../../../core/utils/shows-cards";
import selectGroupPaths from "./select-group-paths";

/**
 * Returns the number of rows with group titles above the column titles. A group whose columns are
 * all hidden does not count.
 */
const selectGroupLevels = createSelector(
  (table: Table) => ({
    isCards: showsCards(table),
    visibleFields: table.selectors.columns().visibleFields,
    paths: selectGroupPaths(table),
  }),
  ({ isCards, visibleFields, paths }): number => {
    // `ColumnGroupRows` draws nothing in cards, so a group there takes no row index and no height.
    if (isCards) return 0;
    let levels = 0;
    for (const field of visibleFields) {
      levels = Math.max(levels, paths.get(field)?.length ?? 0);
    }
    return levels;
  },
);

export default selectGroupLevels;
