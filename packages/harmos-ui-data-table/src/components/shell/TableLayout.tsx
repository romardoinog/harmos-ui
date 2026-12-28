import { memo, Suspense, useCallback } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { TOOLBAR_ATTRIBUTE } from "../../features/exporting/utils/print-attributes";
import { ROOT_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { hasFormulaBar } from "../../features/row-layout/utils/edge-spaces";
import useFormulaEditorPreload from "../editors/use-formula-editor-preload";
import ComputedColumnPanel from "../formulas/ComputedColumnPanel";
import GridView from "../grid/GridView";
import OpenPanel from "../panels/OpenPanel";
import PanelPlace from "../panels/PanelPlace";
import Overlays from "../rows/Overlays";
import CardStrip from "../toolbar/CardStrip";
import DefaultToolbar from "../toolbar/DefaultToolbar";
import PivotFilterNote from "../toolbar/PivotFilterNote";
import CutTextTooltip from "./CutTextTooltip";
import Footer from "./Footer";
import LiveRegion from "./LiveRegion";
import lazyPart from "./lazy-part";
import { useSlots } from "./shell-context";

// The code of the bar loads when a table first shows one, because most tables have no formulas.
const FormulaBar = lazyPart(() => import("../formulas/FormulaBar"));

/** The formula bar. Formulas do not work with a data source or while a pivot is active. */
function FormulaBarArea() {
  const isShown = useTableValue(hasFormulaBar);
  if (!isShown) return null;
  return (
    <Suspense fallback={null}>
      <FormulaBar />
    </Suspense>
  );
}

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
  useFormulaEditorPreload();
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
        <CardStrip />
        <PivotFilterNote />
        <FormulaBarArea />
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
