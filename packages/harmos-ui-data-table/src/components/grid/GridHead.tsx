import { Fragment } from "react";

import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import ColumnGroupRows from "../header/ColumnGroupRows";
import HeaderFilterRow from "../header/HeaderFilterRow";
import { useSlots } from "../shell/shell-context";
import ColumnGap from "./ColumnGap";
import { useColumnPlaces } from "./column-places";
import HeaderCell from "./HeaderCell";
import { useHeadSizes } from "./head-sizes";
import RowNumberPlace from "./RowNumberPlace";

/** The row with the titles of the columns. */
function TitleRow() {
  const slot = useSlots();
  const places = useColumnPlaces();
  const { groupLevels, titleHeight, topSpace } = useHeadSizes();
  const ownSpace = groupLevels === 0 ? topSpace : 0;
  return (
    <div
      role="row"
      aria-rowindex={groupLevels + 1}
      data-top-space={ownSpace > 0 ? "" : undefined}
      className={slot.headRow}
      style={{ height: titleHeight + ownSpace }}
    >
      <RowNumberPlace className="border-b-(length:--head-line) bg-card" />
      {places.map(({ gap, field, index, width, side, inset }) => (
        <Fragment key={field}>
          <ColumnGap width={gap} />
          <HeaderCell
            field={field}
            index={index}
            width={width}
            side={side}
            inset={inset}
          />
        </Fragment>
      ))}
    </div>
  );
}

/**
 * The rows of titles: the groups, the columns and the filters. Cards have only the filters, and the
 * list view has none.
 */
export default function GridHead() {
  const slot = useSlots();
  const { rowCount } = useHeadSizes();
  const isCards = useTableValue(showsCards);
  // `ColumnGroupRows` draws nothing in cards, but it tells a screen reader about a moved column.
  if (rowCount === 0) return isCards ? <ColumnGroupRows /> : null;
  return (
    <div role="rowgroup" className={slot.head}>
      <ColumnGroupRows />
      {isCards ? null : <TitleRow />}
      <HeaderFilterRow />
    </div>
  );
}
