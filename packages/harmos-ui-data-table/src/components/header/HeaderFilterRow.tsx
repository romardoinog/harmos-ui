import { Fragment } from "react";

import { useTableValue } from "../../core/table-context";
import selectHasFilterRow from "../../core/utils/select-has-filter-row";
import showsCards from "../../core/utils/shows-cards";
import ColumnGap from "../grid/ColumnGap";
import { useColumnPlaces } from "../grid/column-places";
import { useHeadSizes } from "../grid/head-sizes";
import RowNumberPlace from "../grid/RowNumberPlace";
import joinClasses from "../shell/join-classes";
import { useSlots } from "../shell/shell-context";
import HeaderFilterCell from "./HeaderFilterCell";

/** The row with a filter field under each title. */
export default function HeaderFilterRow() {
  const slot = useSlots();
  const hasFilterRow = useTableValue(selectHasFilterRow);
  const places = useColumnPlaces();
  const { rowCount, filterHeight } = useHeadSizes();
  const isCards = useTableValue(showsCards);
  if (!hasFilterRow) return null;
  return (
    <div
      role="row"
      aria-rowindex={rowCount}
      className={
        isCards
          ? joinClasses(slot.headRow, "grid grid-cols-2 gap-3 py-3")
          : slot.headRow
      }
      style={isCards ? undefined : { height: filterHeight }}
    >
      <RowNumberPlace className="border-b-(length:--head-line) bg-card" />
      {places.map(({ gap, field, index, width, side, inset }) => (
        <Fragment key={field}>
          {isCards ? null : <ColumnGap width={gap} />}
          <HeaderFilterCell
            field={field}
            index={index}
            width={width}
            side={side}
            inset={inset}
            isCard={isCards}
          />
        </Fragment>
      ))}
    </div>
  );
}
