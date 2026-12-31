import { Fragment, memo } from "react";
import Skeleton from "@romardoinog/harmos-ui/Skeleton";

import { CHECK_FIELD } from "../../core/fields";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import ColumnGap from "../grid/ColumnGap";
import { getPlaceStyle, useColumnPlaces } from "../grid/column-places";
import { isControlColumn } from "../grid/control-columns";
import getColumnTitle from "../grid/get-column-title";
import { useSlots } from "../shell/shell-context";

/** Different widths look like texts. A cell takes one by its column, so it never changes. */
const WIDTHS = ["70%", "55%", "80%", "45%", "65%"] as const;

/** The one cell of a row in the list view, behind the cell of its checkbox. */
function ListSkeleton() {
  const slot = useSlots();
  const hasCheckbox = useTableValue(({ selectors }) =>
    selectors.columns().byField.has(CHECK_FIELD),
  );
  return (
    <div
      role="gridcell"
      aria-colindex={hasCheckbox ? 2 : 1}
      className={`${slot.cell} flex-auto`}
    >
      <Skeleton width="60%" />
    </div>
  );
}

/** The cells of a row that has not loaded yet. */
function SkeletonCells() {
  const table = useTable();
  const slot = useSlots();
  const places = useColumnPlaces();
  const isCards = useTableValue(showsCards);
  const { byField } = useTableValue(({ selectors }) => selectors.columns());
  const isList = useTableValue(
    ({ store }) => store.getProps().listView === true,
  );
  if (isList) return <ListSkeleton />;
  return places.map(({ field, index, gap, ...place }) => {
    const column = byField.get(field);
    if (column === undefined) return null;
    const isControl = isControlColumn(column);
    return (
      <Fragment key={field}>
        {isCards ? null : <ColumnGap width={gap} />}
        <div
          role="gridcell"
          aria-colindex={index + 1}
          data-align={column.align}
          data-control={isControl || undefined}
          data-pinned={isCards ? undefined : (place.side ?? undefined)}
          className={slot.cell}
          style={isCards ? undefined : getPlaceStyle(place)}
        >
          {isCards && !isControl ? (
            <span className={slot.cellLabel}>
              {getColumnTitle(table, column)}
            </span>
          ) : null}
          {isControl ? null : (
            // On a card, the place is as high as a line of text, so the rows arrive without a jump.
            <div
              className={isCards ? "flex h-5 w-2/5 items-center" : "contents"}
            >
              <Skeleton
                width={isCards ? "100%" : WIDTHS[index % WIDTHS.length]}
              />
            </div>
          )}
        </div>
      </Fragment>
    );
  });
}

// `LoadingOverlay` renders its rows again at each scroll to the side, and the cells stay the same.
export default memo(SkeletonCells);
