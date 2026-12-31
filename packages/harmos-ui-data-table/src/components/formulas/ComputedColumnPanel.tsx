import { Suspense, useEffect, useRef, useState } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import Dropdown from "../panels/Dropdown";
import useIsReady from "../panels/use-is-ready";
import useLastButton from "../panels/use-last-button";
import lazyPart from "../shell/lazy-part";
import useLabels from "../shell/use-labels";
import { type ColumnDrafts } from "./computed-definition";

/** Stands in for a form whose code did not load. It closes the dropdown, so no empty one stays open. */
function ClosedForm() {
  const { api } = useTable();
  useEffect(() => api.hideComputedColumnEditor(), [api]);
  return null;
}

// The form brings the code that reads a formula, so it loads when the dropdown opens first. The
// engine loads with it, so the first computed column of a table shows at once after the save.
const ComputedColumnForm = lazyPart(async () => {
  const [form] = await Promise.all([
    import("./ComputedColumnForm"),
    loadFormulaRuntime(),
  ]);
  return form;
}, ClosedForm);

/** The dropdown that adds or changes a computed column. */
export default function ComputedColumnPanel() {
  const { api } = useTable();
  const labels = useLabels();
  const isReadyRef = useIsReady();
  const lastButtonRef = useLastButton();
  const editor = useTableValue((table) => {
    const { store } = table;
    if (store.getProps().disableComputedColumns === true) return null;
    // A pivot and a data source have no rows that a formula can read.
    return hasFormulaRows(table) ? store.getState().computedColumnEditor : null;
  });
  const saved = useTableValue((table) => {
    const columns = table.api.getComputedColumns();
    return columns.find((column) => column.field === editor?.field) ?? null;
  });
  const [drafts] = useState<ColumnDrafts>(() => new Map());
  const field = editor?.field ?? null;
  const isMissing = field != null && saved == null;
  const shownFieldRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isMissing) shownFieldRef.current = field;
    // An undo has removed the column. One that never showed can still arrive with the next props.
    else if (shownFieldRef.current === field) api.hideComputedColumnEditor();
  }, [api, field, isMissing]);
  if (editor == null || isMissing) return null;
  const title =
    saved == null ? labels.newComputedColumn : labels.computedColumn;
  return (
    // Around the dropdown, so it appears with its form and gives the focus to a field of it.
    <Suspense fallback={null}>
      <Dropdown
        // The fields read the saved column only when they appear.
        key={editor.field}
        name="computedColumn"
        label={title}
        onClose={api.hideComputedColumnEditor}
        isReadyRef={isReadyRef}
        lastButtonRef={lastButtonRef}
        className="w-lg"
      >
        <ComputedColumnForm
          title={title}
          saved={saved}
          columnIndex={editor.columnIndex}
          drafts={drafts}
        />
      </Dropdown>
    </Suspense>
  );
}
