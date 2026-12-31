import { useTable, useTableValue } from "../../core/table-context";
import hasDetailPanel from "../../features/row-layout/utils/has-detail-panel";
import { type RowId } from "../../features/rows/types";
import CellButton from "../cells/CellButton";
import useLabels from "../shell/use-labels";

import { ChevronDownIcon } from "@romardoinog/harmos-ui/icons";

interface DetailToggleCellProps {
  id: RowId;
  tabIndex: 0 | -1;
}

/** The button that opens the detail panel of a row. */
export default function DetailToggleCell({
  id,
  tabIndex,
}: DetailToggleCellProps) {
  const table = useTable();
  const { expandDetails, collapseDetails } = useLabels();
  const isOpen = useTableValue(({ api }) =>
    api.getExpandedDetailPanels().has(id),
  );
  // The content depends only on the row and on the callback, so a scroll does not ask for it.
  useTableValue(({ api }) => api.getRow(id));
  useTableValue(({ store }) => store.getProps().getDetailPanelContent);
  const canOpen = hasDetailPanel(table, id);
  const isShown = isOpen && canOpen;
  return (
    <CellButton
      aria-label={isShown ? collapseDetails : expandDetails}
      aria-expanded={isShown}
      disabled={!canOpen}
      tabIndex={tabIndex}
      onClick={() => table.api.toggleDetailPanel(id)}
    >
      <ChevronDownIcon
        className={`transition-transform motion-reduce:transition-none ${isShown ? "rotate-180" : ""}`}
      />
    </CellButton>
  );
}
