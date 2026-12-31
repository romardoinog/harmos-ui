import {
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useState,
} from "react";

import { type TableDomEvent } from "../../core/create-events";
import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import { getDraft } from "../../features/editing/utils/draft-state";
import { toColumnLetters } from "../../features/formulas/utils/column-letters";
import selectFormulaDefinitions from "../../features/formulas/utils/select-formula-definitions";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";
import { type CellCoordinates } from "../../features/selection/types";
import { type CellParams } from "../../types/column";
import { type DataTableLabels } from "../../types/labels";
import ErrorMessage from "../editors/ErrorMessage";
import endEdit, { isInEdit } from "../editors/end-edit";
import readIsSaving from "../editors/is-saving";
import useEditText from "../editors/use-edit-text";
import useLabels from "../shell/use-labels";
import { getBarText, isPlainType } from "./bar-text";
import FormulaInput from "./FormulaInput";
import FormulaPreview from "./FormulaPreview";
import { FORMULA_BAR_ATTRIBUTE } from "./formula-session";
import useBarDraft from "./use-bar-draft";

const FRAME_CLASS =
  "group/bar mx-(--edge-padding) my-3 flex min-w-0 shrink-0 grid-cols-[auto_minmax(0,1fr)] items-start overflow-hidden rounded-2xl @max-md:grid border border-field bg-field-fill shadow-(--control-shadow) outline-(--focus-color,var(--color-accent)) focus-within:border-accent focus-within:outline-(length:--field-focus-width) has-aria-invalid:border-stop has-aria-invalid:outline-stop";

/** Puts a small text on the first line of the field. */
const LINE_CLASS =
  "py-[calc(0.75rem-var(--default-border-width))] pointer-coarse:py-[calc(0.875rem-var(--default-border-width))]";

/**
 * With one line, the bar is as high as a `TextField`. A long formula grows only while a person types
 * here, so the grid below does not jump.
 */
const FIELD_CLASS =
  "max-h-[calc(5lh+1.25rem-var(--default-border-width)*2)] flex-auto not-focus-within:max-h-[calc(1lh+1.25rem-var(--default-border-width)*2)] *:*:py-[calc(0.625rem-var(--default-border-width))]! *:*:pe-4!";

/** A narrow bar has no room beside the field, so the result stands below while a person types. */
const RESULT_CLASS =
  "max-w-2/5 shrink-0 pe-4 @max-md:col-span-2 @max-md:hidden @max-md:max-w-none @max-md:border-t @max-md:border-line @max-md:ps-4 @max-md:group-focus-within/bar:block";

/** Returns the name of a cell: `B2` with the A1 notation, else its column title and its row. */
function getCellName(
  table: Table,
  cell: CellCoordinates | null,
  { cellName }: DataTableLabels,
) {
  const column = cell == null ? null : table.api.getColumn(cell.field);
  if (cell == null || column == null) return "";
  const view = selectFormulaView(table);
  const row = view.getRowPosition(cell.id);
  const position = view.getColumnPosition(cell.field);
  // A group and a total have no number, and no formula can name them.
  if (row == null || position == null) return column.headerName;
  if (selectFormulaDefinitions(table).isA1) {
    return `${toColumnLetters(position)}${row}`;
  }
  return cellName(column.headerName, row);
}

interface BarProps {
  cell: CellCoordinates | null;
  message?: { id: string; text: string } | null;
  /** The text of a formula that is not saved yet. */
  previewText: string | null;
  children: ReactNode;
}

/**
 * The name of the cell, the field, and at the end the result of the draft. A message stands over
 * the page, so it does not move the grid below.
 */
function BarFrame({ cell, message = null, previewText, children }: BarProps) {
  const labels = useLabels();
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const name = useTableValue((table) => getCellName(table, cell, labels));
  const isA1 = useTableValue((table) => selectFormulaDefinitions(table).isA1);
  return (
    <div
      ref={setElement}
      role="group"
      aria-label={name === "" ? labels.formulaBar : name}
      {...{ [FORMULA_BAR_ATTRIBUTE]: "" }}
      className={FRAME_CLASS}
    >
      <span
        // A fixed width keeps the field in its place while the focus moves.
        className={`shrink-0 self-stretch truncate border-e border-line ps-4 pe-3 text-xs text-muted tabular-nums ${LINE_CLASS} ${isA1 ? "w-17" : "w-41 @max-xl:w-25"}`}
      >
        {name}
      </span>
      {children}
      {message == null && cell != null && previewText != null ? (
        <div className={`${RESULT_CLASS} ${LINE_CLASS}`}>
          <FormulaPreview text={previewText} cell={cell} />
        </div>
      ) : null}
      <ErrorMessage
        id={message?.id ?? ""}
        text={message?.text ?? null}
        anchor={element}
      />
    </div>
  );
}

interface ViewBarProps {
  cell: CellCoordinates | null;
  bar: ReturnType<typeof useBarDraft>;
}

/** The bar for a cell in view mode. It saves with Enter, with Tab and when it loses the focus. */
function ViewBar({ cell, bar }: ViewBarProps) {
  const { formulaBar, formulaBarHint } = useLabels();
  const messageId = useId();
  const isEditable = useTableValue(
    ({ api }) => cell != null && api.isCellEditable(cell.id, cell.field),
  );
  const { error } = bar;
  return (
    <BarFrame
      cell={cell}
      message={error == null ? null : { id: messageId, text: error }}
      previewText={bar.isChanged ? bar.text : null}
    >
      <FormulaInput
        aria-label={formulaBar}
        aria-describedby={error == null ? undefined : messageId}
        aria-invalid={error == null ? undefined : true}
        readOnly={!isEditable || bar.isSaving}
        cell={cell}
        value={bar.text}
        initialText={bar.savedText}
        onChange={bar.changeText}
        placeholder={cell == null ? formulaBarHint : undefined}
        onKeyDown={bar.handleKeyDown}
        onBlur={bar.handleBlur}
        className={FIELD_CLASS}
      />
    </BarFrame>
  );
}

/** The bar for a cell in edit mode. The bar and the editor of the cell change the same draft. */
function EditBar({ params, value }: { params: CellParams; value: unknown }) {
  const table = useTable();
  const { formulaBar } = useLabels();
  const { text, changeText } = useEditText({ params, value });
  const savedText = useTableValue((source) => getBarText(source, params));
  const isSaving = useTableValue((source) => readIsSaving(source, params));
  // The editor of the cell picks a date or an option, which this field cannot do.
  const isTyped =
    params.colDef.renderEditCell == null &&
    (isPlainType(params.colDef.type) || text.startsWith("="));
  return (
    <BarFrame cell={params} previewText={text === savedText ? null : text}>
      <FormulaInput
        aria-label={formulaBar}
        readOnly={!isTyped || isSaving}
        cell={params}
        value={text}
        initialText={savedText}
        onChange={changeText}
        onKeyDown={(event: KeyboardEvent & TableDomEvent) => {
          table.events.publish("cellKeyDown", { params, event }, event);
        }}
        onBlur={(event: FocusEvent & TableDomEvent) => {
          if (event.currentTarget === document.activeElement) return;
          if (isInEdit(table, params, event.relatedTarget)) return;
          endEdit(table, params, event);
        }}
        className={FIELD_CLASS}
      />
    </BarFrame>
  );
}

/**
 * The field above the grid with the formula of the focused cell. `TableLayout` draws it only while
 * `hasFormulaBar` holds, because its code loads on demand.
 */
export default function FormulaBar() {
  const cell = useTableValue(({ store }) => {
    const { focused } = store.getState();
    return focused?.kind === "cell" ? focused : null;
  });
  const draft = useTableValue((table) =>
    cell == null ? null : getDraft(table, cell.id, cell.field),
  );
  const { api } = useTable();
  // An edit replaces `ViewBar`, and a refused text must outlast it.
  const bar = useBarDraft(cell, draft != null);
  if (cell == null || draft == null) return <ViewBar cell={cell} bar={bar} />;
  const params = api.getCellParams(cell.id, cell.field);
  if (params == null) return <ViewBar cell={cell} bar={bar} />;
  return <EditBar params={params} value={draft.value} />;
}
