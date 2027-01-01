import { useState } from "react";

import { useTable } from "../../core/table-context";
import { type ComputedColumn } from "../../features/computed-columns/types";
import getComputedColumnIssues from "../../features/computed-columns/utils/get-computed-column-issues";
import useLabels from "../shell/use-labels";
import {
  type ColumnDraft,
  type ColumnDrafts,
  createFieldName,
  getDraft,
  getResultType,
  isNumberFormat,
} from "./computed-definition";

/** The definition that a person changes, with what is wrong with it. */
export default function useDefinition(
  saved: ComputedColumn | null,
  drafts: ColumnDrafts,
) {
  const table = useTable();
  const { formulaErrorText } = useLabels();
  const [draft, setDraft] = useState(() => getDraft(drafts, saved));
  const { title, formula, description, numberFormat, type } = draft;

  /** A press outside closes the editor, so the next opening finds the texts in `drafts`. */
  function change(changes: Partial<Omit<ColumnDraft, "saved">>) {
    const next = { ...draft, ...changes };
    drafts.set(saved?.field ?? null, next);
    setDraft(next);
  }

  /** Closes the editor and drops the unsaved texts. */
  function close() {
    drafts.delete(saved?.field ?? null);
    table.api.hideComputedColumnEditor();
  }

  const field = saved?.field ?? createFieldName(table, title);
  const hasFormula = formula.trim() !== "" && formula.trim() !== "=";
  const shownType = type ?? getResultType(table, formula, field) ?? "number";
  const definition: ComputedColumn = {
    ...saved,
    field,
    headerName: title.trim(),
    formula,
    type: shownType,
    numberFormat: shownType === "number" ? numberFormat : undefined,
    description: description.trim() === "" ? undefined : description.trim(),
  };
  const hasFormat = isNumberFormat(definition.numberFormat ?? {});
  // Not `validateComputedColumn`: its promise would show each message one render late.
  const issues = getComputedColumnIssues(table, definition);
  const isValid = issues.length === 0;
  // The form keys each message by its text, so two issues with one text show once.
  const messages = new Set(
    issues.map(({ message, reason }) =>
      formulaErrorText(message, reason ?? null),
    ),
  );
  return {
    title,
    formula,
    description,
    change,
    close,
    /** Undefined while the options do not fit together, because no number can show then. */
    previewFormat: hasFormat ? definition.numberFormat : undefined,
    definition,
    // An empty formula is wrong too, but nobody has to read that before typing.
    messages: hasFormula ? [...messages] : [],
    canSave: isValid && hasFormat && title.trim() !== "",
  };
}
