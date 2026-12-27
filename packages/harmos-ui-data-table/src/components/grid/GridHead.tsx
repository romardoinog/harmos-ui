import { Fragment, type RefObject } from "react";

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
 * that there is more. An end with a button of `GridHeadScrollButtons` is clear for `--button-room`,
 * the width of that button and its gap to the frame, and the fade comes after it. The scroll padding
 * is that room and the fade together, so a title that takes the focus stands beside them. The buttons
 * stand right before the grid, so each selector with `+*>*>&` goes from there over the grid and the
 * row group to this line.
 */
const CARD_TITLES =
  "[--button-room:calc(2.5rem+var(--edge-padding)-var(--edge-shift))] [--start-clear:0px] [--end-clear:0px] [[data-titles-before]+*>*>&]:[--start-clear:var(--button-room)] [[data-titles-after]+*>*>&]:[--end-clear:var(--button-room)] scroll-px-[calc(var(--button-room)+var(--cell-padding))] overflow-x-auto overscroll-x-contain pe-10 [scrollbar-width:none] motion-safe:scroll-smooth mask-[linear-gradient(to_right,transparent_var(--start-clear),black_calc(var(--start-clear)+var(--cell-padding)),black_calc(100%-var(--end-clear)-var(--cell-padding)),transparent_calc(100%-var(--end-clear)))] rtl:mask-[linear-gradient(to_left,transparent_var(--start-clear),black_calc(var(--start-clear)+var(--cell-padding)),black_calc(100%-var(--end-clear)-var(--cell-padding)),transparent_calc(100%-var(--end-clear)))]";

/** The rows of titles: the groups, the columns and the filters. The list view has none. */
export default function GridHead({
  titlesRef,
}: {
  /** Receives the row of the column titles, which `GridHeadScrollButtons` scrolls. */
  titlesRef: RefObject<HTMLDivElement | null>;
}) {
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
        ref={titlesRef}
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
