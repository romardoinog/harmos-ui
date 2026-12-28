import { useTableValue } from "../../core/table-context";
import useLabels from "../shell/use-labels";
import selectIgnoredRuleCount from "./select-ignored-rule-count";
import selectResultCount from "./select-result-count";
import useActiveRules from "./use-active-rules";

/**
 * On a table below 896px, the text takes a line of its own under the buttons, because an open search
 * beside the actions of an app would cut its numbers. On a wider table, it takes only free room and
 * cuts its end.
 */
const PLACE =
  "order-last w-full @4xl:order-none @4xl:max-w-max @4xl:flex-1 @4xl:truncate";

/**
 * Says how many filters are active and how many rows they and the search leave, for example
 * "2 filters · 14 of 240 rows", and how many filters a pivot ignores. It draws nothing without a
 * filter.
 */
export default function ToolbarSummary() {
  const { filterCount, resultCount, ignoredFilters } = useLabels();
  const { length: count } = useActiveRules();
  const result = useTableValue(selectResultCount);
  const ignoredCount = useTableValue(selectIgnoredRuleCount);

  const texts: Array<string> = [];
  if (count > 0) texts.push(filterCount(count));
  if (result != null) texts.push(resultCount(result.shown, result.total));
  if (ignoredCount > 0) texts.push(ignoredFilters(ignoredCount));
  if (texts.length === 0) return null;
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
