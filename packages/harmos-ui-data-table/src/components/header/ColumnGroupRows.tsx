import { Fragment } from "react";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import ColumnGap from "../grid/ColumnGap";
import { getPlaceStyle, useColumnPlaces } from "../grid/column-places";
import { useHeadSizes } from "../grid/head-sizes";
import RowNumberPlace from "../grid/RowNumberPlace";
import joinClasses from "../shell/join-classes";
import { useSlots } from "../shell/shell-context";
import ColumnGroupTitle from "./ColumnGroupTitle";
import { type GroupSegment, selectGroupSegments } from "./group-segments";
import useColumnKeys from "./use-column-keys";

/** Returns the width of what stays in view at the start: the row numbers and the pinned columns. */
function getStartWidth({ selectors }: Table) {
  const { visibleFields, byField, rowNumberWidth } = selectors.columns();
  let width = rowNumberWidth;
  for (const field of visibleFields) {
    const column = byField.get(field);
    if (column?.pinnedSide === "start") width += column.computedWidth;
  }
  return width;
}

/** Keeps the segments with a column in the page, with the space of the ones left out before each. */
function getShownSegments(
  segments: ReadonlyArray<GroupSegment>,
  shownFields: ReadonlySet<string>,
  rowNumberWidth: number,
) {
  const shown: Array<{ segment: GroupSegment; gap: number }> = [];
  let end = rowNumberWidth;
  for (const segment of segments) {
    if (!segment.fields.some((field) => shownFields.has(field))) continue;
    shown.push({ segment, gap: Math.max(0, segment.offset - end) });
    end = segment.offset + segment.width;
  }
  return shown;
}

/** The rows with the titles of the column groups, above the column titles. Cards have none. */
export default function ColumnGroupRows() {
  useColumnKeys();
  const slot = useSlots();
  const { groupHeight, topSpace } = useHeadSizes();
  const places = useColumnPlaces();
  const rows = useTableValue(selectGroupSegments);
  const startWidth = useTableValue(getStartWidth);
  const rowNumberWidth = useTableValue(
    ({ selectors }) => selectors.columns().rowNumberWidth,
  );
  const isCards = useTableValue(showsCards);
  if (isCards || rows.length === 0) return null;

  const shownFields = new Set(places.map(({ field }) => field));
  return rows.map((segments, level) => (
    <div
      key={level}
      role="row"
      aria-rowindex={level + 1}
      data-top-space={level === 0 && topSpace > 0 ? "" : undefined}
      // The place behind the last column belongs to no group, so it has no line.
      className={joinClasses(slot.headRow, "after:border-b-0")}
      style={{ height: groupHeight + (level === 0 ? topSpace : 0) }}
    >
      <RowNumberPlace className="bg-card" />
      {getShownSegments(segments, shownFields, rowNumberWidth).map(
        ({ segment, gap }) => (
          <Fragment key={segment.fields[0]}>
            <ColumnGap width={gap} />
            {segment.group == null ? (
              <div
                role="presentation"
                data-pinned={segment.side ?? undefined}
                className={joinClasses(slot.headCell, "border-b-0")}
                style={getPlaceStyle(segment)}
              />
            ) : (
              <ColumnGroupTitle
                segment={segment}
                group={segment.group}
                level={level}
                startWidth={startWidth}
              />
            )}
          </Fragment>
        ),
      )}
    </div>
  ));
}
