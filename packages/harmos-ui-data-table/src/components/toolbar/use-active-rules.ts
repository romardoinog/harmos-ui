import { useMemo } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import describeRule from "../panels/describe-rule";
import useLabels from "../shell/use-labels";

/**
 * Returns the texts of the rules that hide rows now. The number on the filter button and the text
 * of `ToolbarSummary` both count them, so the two always agree.
 */
export default function useActiveRules(): ReadonlyArray<string> {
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
