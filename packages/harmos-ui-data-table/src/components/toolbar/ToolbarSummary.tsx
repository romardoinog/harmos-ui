import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { isPagedByServer } from "../../features/pagination/utils/create-pages";
import { isDataRow } from "../rows/get-descendant-count";
import useLabels from "../shell/use-labels";
import useActiveRules from "./use-active-rules";

/** How many rows of the app a filter or a search leaves. */
interface ResultCount {
  shown: number;
  total: number;
}

/**
 * Counts the rows of the app, without the groups and totals that the table made. Null if nothing
 * filters, and if a server filters or pages the rows, because the table then has not every row.
 */
const selectResultCount = createSelector(
  (table: Table) => ({
    tree: table.selectors.rowTree(),
    filteredIds: isPagedByServer(table)
      ? null
      : table.selectors.filteredRowIds(),
  }),
  ({ tree, filteredIds }): ResultCount | null => {
    if (filteredIds == null) return null;
    let shown = 0;
    let total = 0;
    for (const node of tree.nodes.values()) {
      if (!isDataRow(node)) continue;
      total++;
      if (filteredIds.has(node.id)) shown++;
    }
    return total === 0 ? null : { shown, total };
  },
);

/**
 * On a table below 896px, the text takes a line of its own under the buttons, because an open search
 * beside the actions of an app would cut its numbers. On a wider table, it takes only free room and
 * cuts its end.
 */
const PLACE =
  "order-last w-full @4xl:order-none @4xl:max-w-max @4xl:flex-1 @4xl:truncate";

/**
 * Says how many filters are active and how many rows they and the search leave, for example
 * "2 filters · 14 of 240 rows". It draws nothing without a filter, and nothing above cards.
 */
export default function ToolbarSummary() {
  const { filterCount, resultCount } = useLabels();
  const { length: count } = useActiveRules();
  // The count walks over every row, and above cards the text does not show.
  const result = useTableValue((table) =>
    showsCards(table) ? null : selectResultCount(table),
  );
  const isHidden = useTableValue(showsCards);

  const texts: Array<string> = [];
  if (count > 0) texts.push(filterCount(count));
  if (result != null) texts.push(resultCount(result.shown, result.total));
  if (isHidden || texts.length === 0) return null;
  return (
    // `dir` keeps the order of a text in another language than the page.
    <span
      dir="auto"
      className={`text-sm text-muted tabular-nums print:hidden ${PLACE}`}
    >
      {texts.join(" · ")}
    </span>
  );
}
