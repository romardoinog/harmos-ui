import { useMemo } from "react";
import Badge from "@romardoinog/harmos-ui/Badge";
import { type ButtonProps } from "@romardoinog/harmos-ui/Button";
import Tooltip from "@romardoinog/harmos-ui/Tooltip";

import { useTable, useTableValue } from "../../core/table-context";
import describeRule from "../panels/describe-rule";
import isPanelDisabled from "../panels/is-panel-disabled";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import PanelTrigger from "./PanelTrigger";
import { ACTIVE_TONE } from "./ToolbarButton";

import { FilterIcon } from "./icons";

/** Returns the texts of the rules that hide rows now. */
function useActiveRules(): ReadonlyArray<string> {
  const { api } = useTable();
  const labels = useLabels();
  const { items } = useTableValue((table) => table.api.getFilterModel());
  const columns = useTableValue((table) => table.selectors.columns());
  // The api reads the columns itself, so they stand only in the list of dependencies.
  return useMemo(() => {
    const texts: Array<string> = [];
    for (const item of items) {
      const text = describeRule(api, item, labels);
      if (text != null) texts.push(text);
    }
    return texts;
  }, [api, items, labels, columns]);
}

/**
 * The button that opens and closes the panel with the filters. It shows the number of the active
 * rules, and lists them in its tooltip.
 */
export default function FilterPanelTrigger({
  children,
  className = "",
  ...props
}: ButtonProps) {
  const labels = useLabels();
  const rules = useActiveRules();
  const isDisabled = useTableValue((table) =>
    isPanelDisabled(table, "filters"),
  );
  if (isDisabled) return null;

  const { length: count } = rules;
  const { title, children: content } = getTriggerContent(
    children,
    labels.filters,
  );
  const list = rules.map((rule, index) => (
    // Two rules can have the same text, and the list has no state.
    <li key={index}>{rule}</li>
  ));
  return (
    <Badge
      // The copy of the toolbar in a print shows no controls.
      className="print:hidden"
      // The taller button of a touch screen would lift the number away from the icon. In the default
      // toolbar, the buttons for a mouse stand close, so a smaller number stays clear of the next icon.
      classes={{
        badge:
          "ring-card pointer-coarse:translate-y-0 [[data-toolbar-group]_&]:pointer-fine:h-4 [[data-toolbar-group]_&]:pointer-fine:min-w-4 [[data-toolbar-group]_&]:pointer-fine:translate-x-1 [[data-toolbar-group]_&]:pointer-fine:-translate-y-2 [[data-toolbar-group]_&]:pointer-fine:px-1 [[data-toolbar-group]_&]:pointer-fine:text-[0.6875rem]",
      }}
      invisible={count === 0}
      badgeContent={<span aria-hidden="true">{count}</span>}
    >
      <Tooltip title={count === 0 ? null : <ul>{list}</ul>}>
        <PanelTrigger
          startIcon={<FilterIcon />}
          // The list of the rules is the better tooltip.
          title={count === 0 ? title : undefined}
          {...props}
          className={`${count === 0 ? "" : ACTIVE_TONE} ${className}`}
          panel="filters"
        >
          {content}
          {count === 0 ? null : (
            <span className="sr-only">{`, ${labels.activeFilters(count)}`}</span>
          )}
        </PanelTrigger>
      </Tooltip>
    </Badge>
  );
}
