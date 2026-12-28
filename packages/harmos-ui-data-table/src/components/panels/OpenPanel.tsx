import {
  type ComponentType,
  Suspense,
  useEffect,
  useEffectEvent,
  useState,
} from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { type DataTableSlots } from "../../types/props";
import { type PanelName } from "../../types/state";
import { retriedPart } from "../shell/lazy-part";
import { useAnnounce } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import Dropdown from "./Dropdown";
import isPanelDisabled from "./is-panel-disabled";
import useIsReady from "./use-is-ready";
import useLastButton from "./use-last-button";

/**
 * Stands in for a panel whose code did not load. It closes the panel, so no empty dropdown stays
 * open, and tells a screen reader why.
 */
function ClosedPanel() {
  const { api } = useTable();
  const { openFailed } = useLabels();
  const announce = useAnnounce();
  const close = useEffectEvent(() => {
    api.hidePanel();
    announce(openFailed);
  });
  useEffect(() => close(), []);
  return null;
}

// The code of a panel loads when the panel opens first, because most visits open none.
const ColumnsPanel = retriedPart(
  () => import("./columns/ColumnsPanel"),
  ClosedPanel,
);
const FilterPanel = retriedPart(
  () => import("./filters/FilterPanel"),
  ClosedPanel,
);
const PivotPanel = retriedPart(() => import("./pivot/PivotPanel"), ClosedPanel);

type PanelSlot = Extract<
  keyof DataTableSlots,
  "columnsPanel" | "filterPanel" | "pivotPanel"
>;

interface PanelParts {
  slot: PanelSlot;
  Content: ComponentType;
  className: string;
}

const PANELS: Readonly<Record<PanelName, PanelParts>> = {
  columns: { slot: "columnsPanel", Content: ColumnsPanel, className: "w-80" },
  // Wide enough for the three fields of a rule in one line.
  filters: {
    slot: "filterPanel",
    Content: FilterPanel,
    className: "w-[40rem]",
  },
  pivot: { slot: "pivotPanel", Content: PivotPanel, className: "w-80" },
};

/** The open panel: the columns, the filters or the pivot, as a dropdown at its button. */
export default function OpenPanel() {
  const { api } = useTable();
  const labels = useLabels();
  const isReadyRef = useIsReady();
  const lastButtonRef = useLastButton();
  const chosenPanel = useTableValue(({ store }) => store.getState().openPanel);
  const openPanel = useTableValue((table) =>
    chosenPanel == null || isPanelDisabled(table, chosenPanel)
      ? null
      : chosenPanel,
  );
  // A panel of `initialState` can wait for the columns. Nobody has opened it when they arrive.
  const [waitingPanel, setWaitingPanel] = useState(
    openPanel == null ? chosenPanel : null,
  );
  if (waitingPanel != null && waitingPanel !== chosenPanel) {
    setWaitingPanel(null);
  }
  const Own = useTableValue(({ store }) =>
    openPanel == null
      ? null
      : (store.getProps().slots?.[PANELS[openPanel].slot] ?? null),
  );
  if (openPanel == null) return null;
  const { Content, className } = PANELS[openPanel];
  const Shown = Own ?? Content;
  return (
    // Around the dropdown, so it appears with its content and gives the focus to a control of it.
    <Suspense fallback={null}>
      <Dropdown
        key={openPanel}
        name={openPanel}
        label={labels[openPanel]}
        onClose={api.hidePanel}
        isReadyRef={isReadyRef}
        hasWaited={openPanel === waitingPanel}
        lastButtonRef={lastButtonRef}
        className={className}
      >
        <Shown />
      </Dropdown>
    </Suspense>
  );
}
