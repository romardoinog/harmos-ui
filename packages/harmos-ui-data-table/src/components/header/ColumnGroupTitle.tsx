import { type KeyboardEvent, useRef } from "react";
import Tooltip from "@romardoinog/harmos-ui/Tooltip";

import { type TableDomEvent } from "../../core/create-events";
import { useTable } from "../../core/table-context";
import { type ColumnGroup } from "../../features/columns/types";
import { TEXT_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { getPlaceStyle } from "../grid/column-places";
import { isFromPortal } from "../grid/use-cell-events";
import useFocusTarget, { useIsTabStop } from "../grid/use-focus-target";
import joinClasses from "../shell/join-classes";
import { useSlots } from "../shell/shell-context";
import { type GroupSegment } from "./group-segments";

interface ColumnGroupTitleProps {
  segment: GroupSegment;
  group: ColumnGroup;
  level: number;
  /** The width of the columns pinned at the start, in pixels. They cover what scrolls. */
  startWidth: number;
}

/** The title of a column group above its columns. Its text stays in view while the group does. */
export default function ColumnGroupTitle({
  segment,
  group,
  level,
  startWidth,
}: ColumnGroupTitleProps) {
  const { events } = useTable();
  const slot = useSlots();
  const { fields, index, side } = segment;
  const [field = ""] = fields;
  const target = { kind: "columnGroup", level, field } as const;
  const ref = useRef<HTMLDivElement | null>(null);
  const handleFocus = useFocusTarget(ref, target);
  const tabIndex = useIsTabStop(target) ? 0 : -1;
  const { groupId, headerName = groupId, description = null } = group;
  // Without a name, the tooltip would name the content of the app with the description.
  const needsName = group.renderHeaderGroup != null && description != null;
  const isOwnText = group.renderHeaderGroup == null && description == null;

  const title = (
    <span
      {...(needsName ? { role: "group", "aria-label": headerName } : null)}
      {...(isOwnText ? { [TEXT_ATTRIBUTE]: "" } : null)}
      className="sticky min-w-0 truncate"
      // The columns pinned at the start do not cover a title that is pinned too.
      style={{
        insetInlineStart: `calc(var(--cell-start) + ${side == null ? startWidth : 0}px)`,
      }}
      // Only a text with a tooltip needs the focus. Without it, the cell takes the focus.
      tabIndex={description == null ? undefined : tabIndex}
    >
      {group.renderHeaderGroup?.({ groupId, headerName, fields }) ?? headerName}
    </span>
  );
  return (
    <div
      ref={ref}
      role="columnheader"
      tabIndex={-1}
      aria-colindex={index + 1}
      aria-colspan={fields.length > 1 ? fields.length : undefined}
      data-pinned={side ?? undefined}
      // `clip` cuts a long text off too, but only `hidden` would stop the text from staying in view.
      className={joinClasses(
        slot.headCell,
        "overflow-clip",
        group.headerClassName,
      )}
      style={getPlaceStyle(segment)}
      onFocus={handleFocus}
      onKeyDown={(event: KeyboardEvent & TableDomEvent) => {
        if (isFromPortal(event)) return;
        events.publish("headerKeyDown", { field, event }, event);
      }}
    >
      {description == null ? (
        title
      ) : (
        <Tooltip title={description}>{title}</Tooltip>
      )}
    </div>
  );
}
