import { type Table } from "../../../core/table";
import showsCards from "../../../core/utils/shows-cards";
import { hasFormulaRows } from "../../formulas/utils/select-formula-rows";
import { hasPages } from "../../pagination/utils/create-pages";
import selectSelectedCount from "../../selection/utils/select-selected-count";
import hasDetailPanel from "./has-detail-panel";
import selectRowSizes from "./select-row-sizes";

/**
 * The added height of the first title row without a toolbar, and of the last row without a footer, in
 * pixels. The content stands in the middle of its row, so half of it is above and half is below.
 */
const EDGE_SPACE = 4;

/** Whether the bar with the formula shows. A data source and an active pivot have no formulas. */
export function hasFormulaBar(table: Table): boolean {
  const { showFormulaBar, disableFormulas } = table.store.getProps();
  if (showFormulaBar !== true || disableFormulas === true) return false;
  return hasFormulaRows(table);
}

/** Whether the footer shows. The default footer hides while it has nothing to say. */
export function hasFooter(table: Table): boolean {
  const props = table.store.getProps();
  if (props.hideFooter === true) return false;
  if (props.slots?.footer != null || props.hideFooterRowCount !== true) {
    return true;
  }
  if (props.hideFooterPagination !== true && hasPages(table)) return true;
  return (
    props.hideFooterSelectedRowCount !== true && selectSelectedCount(table) > 0
  );
}

/**
 * Returns the added height of the first title row. It is 0 below a toolbar or a formula bar, and in
 * cards, which have no titles.
 */
export function getTopSpace(table: Table): number {
  if (showsCards(table)) return 0;
  const hasStrip =
    table.store.getProps().showToolbar === true || hasFormulaBar(table);
  return hasStrip ? 0 : EDGE_SPACE;
}

const hasPinnedEnd = ({ store }: Table) =>
  (store.getProps().pinnedRows?.bottom?.length ?? 0) > 0;

/** Returns the added height of the last row that is pinned at the bottom. */
export function getPinnedEndSpace(table: Table): number {
  return hasPinnedEnd(table) && !hasFooter(table) ? EDGE_SPACE : 0;
}

/**
 * Returns the added height of the last row of the page. It is 0 if something else stands between
 * the row and the frame: the footer, a pinned row, an open detail panel or a free space.
 */
export function getEndSpace(table: Table): number {
  if (hasPinnedEnd(table) || hasFooter(table)) return 0;
  const lastId = table.selectors.pageRowIds().at(-1) ?? null;
  if (lastId == null) return 0;
  if ((selectRowSizes(table).spacings?.at(-1)?.bottom ?? 0) > 0) return 0;
  const isPanelOpen =
    table.store.getProps().getDetailPanelContent != null &&
    table.api.getExpandedDetailPanels().has(lastId) &&
    hasDetailPanel(table, lastId);
  return isPanelOpen ? 0 : EDGE_SPACE;
}

/**
 * Returns the space that `autoPageSize` keeps free below the rows. It does not ask which rows are
 * on the page, because the page depends on this value.
 */
export function getReservedEndSpace(table: Table): number {
  return hasFooter(table) ? 0 : EDGE_SPACE;
}
