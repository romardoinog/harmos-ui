import { Fragment } from "react";

import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import ColumnGroupRows from "../header/ColumnGroupRows";
import HeaderFilterRow from "../header/HeaderFilterRow";
import joinClasses from "../shell/join-classes";
import { useSlots } from "../shell/shell-context";
import ColumnGap from "./ColumnGap";
import { useColumnPlaces } from "./column-places";
import HeaderCell from "./HeaderCell";
import { useHeadSizes } from "./head-sizes";
import RowNumberPlace from "./RowNumberPlace";

/**
 * Above the cards, the titles stand in one line that scrolls sideways. Its ends fade out to show
 * that there is more. The space at each end is as wide as the fade, so the first and the last title
 * are clear when the line stands at its end.
 */
const CARD_TITLES =
  "scroll-ps-(--cell-padding) scroll-pe-10 overflow-x-auto overscroll-x-contain pe-10 [scrollbar-width:none] mask-[linear-gradient(to_right,transparent,black_var(--cell-padding),black_calc(100%-2.5rem),transparent)] rtl:mask-[linear-gradient(to_left,transparent,black_var(--cell-padding),black_calc(100%-2.5rem),transparent)]";

/** The rows of titles: the groups, the columns and the filters. The list view has none. */
export default function GridHead() {
  const slot = useSlots();
  const places = useColumnPlaces();
  const { rowCount, groupLevels, titleHeight, topSpace } = useHeadSizes();
  const isCards = useTableValue(showsCards);
  if (rowCount === 0) return null;
  // Cards draw no rows for the groups, so their titles are always the first row.
  const ownSpace = isCards || groupLevels === 0 ? topSpace : 0;
  return (
    <div role="rowgroup" className={slot.head}>
      <ColumnGroupRows />
      <div
        role="row"
        aria-rowindex={groupLevels + 1}
        data-top-space={ownSpace > 0 ? "" : undefined}
        className={joinClasses(slot.headRow, isCards ? CARD_TITLES : null)}
        style={isCards ? undefined : { height: titleHeight + ownSpace }}
      >
        <RowNumberPlace className="border-b-(length:--head-line) bg-card" />
        {places.map(({ gap, field, index, width, side, inset }) => (
          <Fragment key={field}>
            {isCards ? null : <ColumnGap width={gap} />}
            <HeaderCell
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
      <HeaderFilterRow />
    </div>
  );
}
