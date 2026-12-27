import {
  type ReactNode,
  Suspense,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import Checkbox from "@romardoinog/harmos-ui/Checkbox";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { type EditCellProps } from "../../features/editing/types";
import { getDraft } from "../../features/editing/utils/draft-state";
import { isUnfitNumber } from "../../features/editing/utils/entered-values";
import { type CellParams, type ColumnState } from "../../types/column";
import { type DataTableLabels } from "../../types/labels";
import { JUSTIFY } from "../shell/align-classes";
import lazyPart from "../shell/lazy-part";
import useLabels from "../shell/use-labels";
import createEditorEvents from "./create-editor-events";
import ErrorMessage from "./ErrorMessage";
import getEditorKind, {
  type EditorKind,
  isEditorFloating,
} from "./get-editor-kind";
import readIsSaving from "./is-saving";
import { OptionEditor, OptionsEditor } from "./OptionEditors";
import TextEditor from "./TextEditor";
import { type EditorProps } from "./types";
import {
  getFormulaEditor,
  loadFormulaEditor,
} from "./use-formula-editor-preload";
import WaitingMark from "./WaitingMark";

// The formula editor brings the code that reads a formula, so it loads on demand. If that code
// does not arrive, the field for a text takes the formula.
const LazyFormulaEditor = lazyPart(loadFormulaEditor, TextEditor);

/** The formula editor. With its code here it renders in the first pass, which `lazy` never does. */
function FormulaEditor(props: EditorProps) {
  // Chosen once per cell: another component would mount the field again and lose the caret.
  const [Editor] = useState(() => getFormulaEditor() ?? LazyFormulaEditor);
  return <Editor {...props} />;
}

const EDITORS = {
  text: TextEditor,
  longText: TextEditor,
  date: TextEditor,
  option: OptionEditor,
  options: OptionsEditor,
  checkbox: CheckboxEditor,
  formula: FormulaEditor,
} as const satisfies Record<
  Exclude<EditorKind, "own">,
  (props: EditorProps) => ReactNode
>;

const FIELDS =
  "input:not([aria-hidden=true]), textarea, button, [role=checkbox], [tabindex]";

/** The check box stands where the closed cell has its mark. */
function CheckboxEditor(props: EditorProps) {
  const { params, value, label, hasError, isSaving, isCard } = props;
  const { id, field, api, tabIndex, colDef } = params;
  // A card has every value at the end of its line.
  const place = isCard
    ? "min-h-10 justify-end"
    : `px-[var(--cell-start)_var(--cell-end)] ${JUSTIFY[colDef.align]}`;
  return (
    <div className={`flex h-full items-center ${place}`}>
      <Checkbox
        aria-label={label}
        aria-invalid={hasError || undefined}
        checked={value === true}
        readOnly={isSaving}
        tabIndex={tabIndex}
        onChange={(_event, isChecked) => {
          void api.setEditCellValue({ id, field, value: isChecked });
        }}
      />
    </div>
  );
}

/** Gives the focus to the field of an editor, with the caret behind the text. */
function focusField(editor: HTMLElement) {
  if (editor.contains(document.activeElement)) return;
  // The buttons that remove a choice stand in front of the field that finds one.
  const field =
    editor.querySelector<HTMLElement>("[role=combobox]") ??
    editor.querySelector<HTMLElement>(FIELDS);
  if (field == null) return;
  field.focus({ preventScroll: true });
  const isText =
    field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement;
  // A date input has no caret, and it throws for one.
  if (isText && field.selectionEnd != null) {
    field.setSelectionRange(field.value.length, field.value.length);
  }
}

/** Follows the focus of the table. A new kind of editor has a new field, which needs it again. */
function useEditorFocus(
  element: HTMLElement | null,
  hasFocus: boolean,
  kind: EditorKind,
) {
  useLayoutEffect(() => {
    if (hasFocus && element != null) focusField(element);
  }, [hasFocus, element, kind]);
}

/** It takes the corner of its cell, because a cell in a corner of the table cuts what is outside. */
const TABLE_FRAME =
  "rounded-[inherit] -outline-offset-(--focus-width) outline-(--focus-color,var(--color-accent)) inset-ring-(length:--default-border-width) inset-ring-line focus-within:outline-(length:--focus-width) data-invalid:outline-(length:--focus-width) data-invalid:outline-stop";

/** Returns what a built-in editor says about its error. Null without an error or without a text. */
function getMessage(
  table: Table,
  column: ColumnState,
  { value, error }: EditCellProps,
  { unfitValue }: DataTableLabels,
) {
  if (typeof error === "string" && error !== "") return error;
  // The engine marks such a text without a reason, because it has no texts of its own.
  const isUnfit = error === true && isUnfitNumber(table, column, value);
  return isUnfit ? unfitValue : null;
}

interface BuiltInEditorProps extends Omit<EditorProps, "isSaving"> {
  kind: keyof typeof EDITORS;
  /** Whether a check of the value runs. */
  isChecking: boolean;
}

/** The editor of a column type with its turning circle. It takes no value while the save runs. */
function BuiltInEditor({ kind, isChecking, ...props }: BuiltInEditorProps) {
  const { params } = props;
  const isSaving = useTableValue((table) => readIsSaving(table, params));
  const Editor = EDITORS[kind];
  return (
    <>
      <Editor {...props} isSaving={isSaving} />
      <WaitingMark
        params={params}
        kind={kind}
        isChecking={isChecking}
        isSaving={isSaving}
        isCard={props.isCard}
      />
    </>
  );
}

interface EditFieldProps {
  params: CellParams;
  draft: EditCellProps;
  kind: EditorKind;
}

/** The editor with what stands around it: the focus, the message and the turning circle. */
function EditField({ params, draft, kind }: EditFieldProps) {
  const table = useTable();
  const labels = useLabels();
  const isCard = useTableValue(showsCards);
  const messageId = useId();
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const events = useMemo(
    () => createEditorEvents(table, params),
    [table, params],
  );

  const { colDef } = params;
  useEditorFocus(element, params.hasFocus, kind);

  const { value, error = null, isProcessingProps = false } = draft;
  const isFloating = useTableValue((source) =>
    isEditorFloating(source, params, value),
  );
  const hasError = Boolean(error);
  const isOwn = kind === "own";
  // An own editor shows the error itself.
  const message = isOwn ? null : getMessage(table, colDef, draft, labels);

  let editor: ReactNode;
  if (isOwn) {
    const ownParams = { ...params, value, error, isProcessingProps };
    editor = colDef.renderEditCell?.(ownParams);
  } else {
    editor = (
      <BuiltInEditor
        kind={kind}
        isChecking={isProcessingProps}
        params={params}
        value={value}
        label={labels.editCell(colDef.headerName)}
        hasError={hasError}
        message={message}
        messageId={message == null ? undefined : messageId}
        isCard={isCard}
        isFloating={isFloating}
      />
    );
  }
  // A field over the cell has its own outline.
  const hasFrame = !isCard && !isOwn && !isFloating;
  return (
    <div
      ref={setElement}
      aria-busy={isProcessingProps || undefined}
      data-invalid={(!isOwn && hasError) || undefined}
      className={`relative min-w-0 flex-auto self-stretch text-start ${hasFrame ? TABLE_FRAME : ""}`}
      {...events}
    >
      {editor}
      <ErrorMessage id={messageId} text={message} anchor={element} />
    </div>
  );
}

/** The editor of a cell in edit mode: the `renderEditCell` of the app, or one for the column type. */
export default function EditCell({ params }: { params: CellParams }) {
  const table = useTable();
  const { id, field, colDef } = params;
  // Without a draft, the edit has just ended.
  const draft = useTableValue((source) => getDraft(source, id, field));
  if (draft == null) return null;
  const kind = getEditorKind(table, colDef, draft.value);
  return (
    // Around the whole field, so it appears with its editor and can give the focus to it.
    <Suspense fallback={null}>
      <EditField params={params} draft={draft} kind={kind} />
    </Suspense>
  );
}
