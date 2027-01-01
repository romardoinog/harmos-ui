import IconButton from "@romardoinog/harmos-ui/IconButton";
import Tooltip from "@romardoinog/harmos-ui/Tooltip";

import { useTable, useTableValue } from "../../core/table-context";
import { ROW_TOUCH_SIZE } from "../cells/CellButton";
import useLabels from "../shell/use-labels";
import { selectComputedMarks, selectFilterCounts } from "./column-marks";
import { TITLE_BUTTON_EVENTS } from "./title-button-events";

import { WarningIcon } from "@romardoinog/harmos-ui/icons";
import { FilterIcon } from "../toolbar/icons";

/** Says that a formula fills the column, and shows the formula or what is wrong with it. */
export function ComputedBadge({ field }: { field: string }) {
  const { computedColumnMark, computedColumnProblem, formulaErrorText } =
    useLabels();
  const mark = useTableValue((table) => selectComputedMarks(table).get(field));
  if (mark == null) return null;
  const { formula, problem } = mark;
  const text =
    problem == null
      ? null
      : formulaErrorText(problem.message, problem.reason ?? null);
  const hasProblem = text != null;
  return (
    <Tooltip title={text ?? formula}>
      <span
        role="img"
        aria-label={
          hasProblem ? computedColumnProblem(text) : computedColumnMark
        }
        className={`shrink-0 ${hasProblem ? "text-base text-review" : "font-mono text-[0.6875rem] text-muted italic"}`}
      >
        {hasProblem ? <WarningIcon /> : "ƒx"}
      </span>
    </Tooltip>
  );
}

/** For a finger it is wider than its icon, and the title needs the empty space around that. */
const TITLE_BADGE_SIZE = `h-6 min-w-6 gap-1 rounded-lg px-1 pointer-coarse:-mx-2 pointer-coarse:rounded-xl ${ROW_TOUCH_SIZE}`;

/** Shows how many filters a column has, and opens their panel. */
export function FilterBadge({ field }: { field: string }) {
  const { api } = useTable();
  const { activeFilters, formatNumber } = useLabels();
  const count = useTableValue(
    (table) => selectFilterCounts(table).get(field) ?? 0,
  );
  const hasPanel = useTableValue(
    ({ store }) => store.getProps().disableColumnFilter !== true,
  );
  if (count === 0) return null;
  const content = (
    <>
      <FilterIcon />
      {count === 1 ? null : (
        <span className="text-[0.6875rem] tabular-nums">
          {formatNumber(count)}
        </span>
      )}
    </>
  );
  if (!hasPanel) {
    return (
      <span
        role="img"
        aria-label={activeFilters(count)}
        className="flex shrink-0 items-center gap-1 text-base text-accent"
      >
        {content}
      </span>
    );
  }
  return (
    <IconButton
      {...TITLE_BUTTON_EVENTS}
      aria-label={activeFilters(count)}
      tabIndex={-1}
      size="small"
      color="primary"
      className={`flex w-auto items-center justify-center ${TITLE_BADGE_SIZE}`}
      onClick={(event) => {
        event.stopPropagation();
        api.showFilterPanel(field);
      }}
    >
      {content}
    </IconButton>
  );
}
