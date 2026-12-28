import { memo, useLayoutEffect, useRef } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { DETAIL_PANEL_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { DEFAULT_PANEL_HEIGHT } from "../../features/row-layout/constants";
import hasDetailPanel from "../../features/row-layout/utils/has-detail-panel";
import { type RowId } from "../../features/rows/types";
import DetailPanel from "../rows/DetailPanel";
import { useSlots } from "../shell/shell-context";
import useTableProps from "../shell/use-table-props";
import {
  type MeasuredPart,
  type ObserveHeight,
} from "./create-height-observer";
import GridRow, { type GridRowProps } from "./GridRow";

/** Returns the ref of an element whose height the table stores while `isActive`. */
function useMeasuredHeight(
  observe: ObserveHeight,
  { id, part, isActive }: { id: RowId; part: MeasuredPart; isActive: boolean },
) {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    if (!isActive || ref.current == null) return undefined;
    return observe(ref.current, id, part);
  }, [observe, id, part, isActive]);
  return ref;
}

/** The open detail panel under a row. Its content decides the height with `auto`. */
function DetailArea({ id, observe }: { id: RowId; observe: ObserveHeight }) {
  const table = useTable();
  const slot = useSlots();
  const { getDetailPanelHeight } = useTableProps();
  // The panel stays in view while the columns scroll to the side.
  const width = useTableValue(({ store }) => store.getState().viewportWidth);
  const row = useTableValue(({ api }) => api.getRow(id));
  let height: number | "auto" = DEFAULT_PANEL_HEIGHT;
  if (row != null && getDetailPanelHeight != null) {
    height = getDetailPanelHeight({ id, row, api: table.api });
  }
  const hasPanel = hasDetailPanel(table, id);
  const ref = useMeasuredHeight(observe, {
    id,
    part: "measuredPanelHeights",
    // The content can arrive after the row is open, and only then is there an element to measure.
    isActive: hasPanel && height === "auto",
  });
  if (!hasPanel) return null;
  return (
    <div
      ref={ref}
      {...{ [DETAIL_PANEL_ATTRIBUTE]: "" }}
      className={`pointer-events-auto sticky start-0 ${slot.detailPanel}`}
      style={{ height, width: width === 0 ? undefined : width }}
    >
      <DetailPanel id={id} />
    </div>
  );
}

interface BodyRowProps extends GridRowProps {
  /** The distance from the first row, in pixels. */
  top: number;
  spaceAbove: number;
  spaceBelow: number;
  observe: ObserveHeight;
}

/** Places a row of the page, with its free space and its open detail panel. */
function BodyRow({
  top,
  spaceAbove,
  spaceBelow,
  observe,
  ...row
}: BodyRowProps) {
  const { id, height } = row;
  const isOpen = useTableValue(({ api, store }) => {
    if (store.getProps().getDetailPanelContent == null) return false;
    return api.getExpandedDetailPanels().has(id);
  });
  const hasBorder = useTableValue(
    ({ store }) => store.getProps().rowSpacingType === "border",
  );
  const ref = useMeasuredHeight(observe, {
    id,
    part: "measuredRowHeights",
    isActive: height == null,
  });
  return (
    <div
      role="presentation"
      // It lies over the cells that reach here from a row above, and they need the pointer.
      className="pointer-events-none absolute inset-x-0 border-line"
      style={
        hasBorder
          ? { top, borderTopWidth: spaceAbove, borderBottomWidth: spaceBelow }
          : { top, paddingTop: spaceAbove, paddingBottom: spaceBelow }
      }
    >
      <GridRow ref={ref} {...row} />
      {isOpen ? <DetailArea id={id} observe={observe} /> : null}
    </div>
  );
}

export default memo(BodyRow);
