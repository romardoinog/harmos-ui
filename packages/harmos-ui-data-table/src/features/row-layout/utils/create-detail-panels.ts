import createModel from "../../../core/create-model";
import { DETAIL_FIELD } from "../../../core/fields";
import { type Table } from "../../../core/table";
import { type RowLayoutApi } from "../types";
import hasDetailPanel from "./has-detail-panel";

type DetailPanelsApi = Pick<
  RowLayoutApi,
  "getExpandedDetailPanels" | "setExpandedDetailPanels" | "toggleDetailPanel"
>;

/** Opens a panel with Space in its column, or with Ctrl and Enter in any cell of the row. */
function listenToKeys(table: Table) {
  table.events.subscribe("cellKeyDown", ({ params, event }) => {
    if (event.defaultTablePrevented === true) return;
    if (params.cellMode === "edit" || event.altKey || event.shiftKey) return;
    let isToggle = event.key === " " && params.field === DETAIL_FIELD;
    if (event.ctrlKey || event.metaKey) isToggle = event.key === "Enter";
    if (!isToggle || !hasDetailPanel(table, params.id)) return;
    event.preventDefault();
    event.defaultTablePrevented = true;
    table.api.toggleDetailPanel(params.id);
  });
}

/** Creates the methods that open and close the panels under the rows, with their keys. */
export default function createDetailPanels(table: Table): DetailPanelsApi {
  const { getState, getProps, setState } = table.store;
  const model = createModel(table, {
    readProp: () => getProps().detailPanelExpandedRowIds,
    readState: () => getState().detailPanelExpandedRowIds,
    writeState: (ids) => setState({ detailPanelExpandedRowIds: ids }),
    onChange: (ids) => getProps().onDetailPanelExpandedRowIdsChange?.(ids),
    event: null,
  });
  listenToKeys(table);

  return {
    getExpandedDetailPanels: model.get,
    setExpandedDetailPanels: model.set,
    toggleDetailPanel(id) {
      const ids = new Set(model.get());
      if (!ids.delete(id)) ids.add(id);
      model.set(ids);
    },
  };
}
