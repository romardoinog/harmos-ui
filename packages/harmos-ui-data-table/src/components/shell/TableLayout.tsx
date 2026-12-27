import { memo, useCallback } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { TOOLBAR_ATTRIBUTE } from "../../features/exporting/utils/print-table";
import { ROOT_ATTRIBUTE } from "../../features/focus/utils/find-element";
import ComputedColumnPanel from "../formulas/ComputedColumnPanel";
import FormulaBar from "../formulas/FormulaBar";
import GridView from "../grid/GridView";
import OpenPanel from "../panels/OpenPanel";
import PanelPlace from "../panels/PanelPlace";
import Overlays from "../rows/Overlays";
import DefaultToolbar from "../toolbar/DefaultToolbar";
import CutTextTooltip from "./CutTextTooltip";
import Footer from "./Footer";
import LiveRegion from "./LiveRegion";
import { useSlots } from "./shell-context";

function ToolbarArea() {
  const slot = useSlots();
  const isShown = useTableValue(
    (table) => table.store.getProps().showToolbar === true,
  );
  const OwnToolbar = useTableValue(
    (table) => table.store.getProps().slots?.toolbar ?? null,
  );
  if (!isShown) return null;
  const Content = OwnToolbar ?? DefaultToolbar;
  return (
    <div {...{ [TOOLBAR_ATTRIBUTE]: "" }} className={slot.toolbar}>
      <Content />
    </div>
  );
}

/** The parts of the table in one frame: the toolbar, the grid and the footer. */
function TableLayout() {
  const { elements } = useTable();
  const slot = useSlots();
  const height = useTableValue((table) => table.store.getProps().height);
  const setRoot = useCallback(
    (element: HTMLDivElement | null) => {
      elements.root = element;
    },
    [elements],
  );
  return (
    <div
      ref={setRoot}
      {...{ [ROOT_ATTRIBUTE]: "" }}
      className={slot.root}
      style={{ height }}
    >
      <div className={slot.frame}>
        <ToolbarArea />
        <FormulaBar />
        {/* The cells reach a corner of the frame only where no other part stands in it. */}
        <div className="flex min-h-0 min-w-0 flex-auto [--frame-bottom-corner:var(--frame-corner)] [--top-corner:var(--frame-corner)] has-[~:not(:empty)]:[--frame-bottom-corner:0px] [:not(:empty)~&]:[--top-corner:0px]">
          <div className="relative flex min-h-0 min-w-0 flex-auto flex-col [--frame-end-corner:var(--frame-corner)]">
            <GridView />
            <Overlays />
            <PanelPlace />
          </div>
        </div>
        <Footer />
      </div>
      <OpenPanel />
      <ComputedColumnPanel />
      <CutTextTooltip />
      <LiveRegion />
    </div>
  );
}

export default memo(TableLayout);
