import { type KeyboardEvent, useId, useRef, useState } from "react";
import Button from "@romardoinog/harmos-ui/Button";
import Label from "@romardoinog/harmos-ui/Label";
import Select from "@romardoinog/harmos-ui/Select";
import TextField from "@romardoinog/harmos-ui/TextField";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import { type ComputedColumn } from "../../features/computed-columns/types";
import { type DataTableLabels } from "../../types/labels";
import { OUTLINED_FORMULA } from "../editors/field-classes";
import { PANEL_FOCUS_ATTRIBUTE } from "../panels/use-panel-focus";
import useLabels from "../shell/use-labels";
import { type ColumnDrafts, getPreviewRowId } from "./computed-definition";
import FormulaInput, { type FormulaInputHandle } from "./FormulaInput";
import FormulaPreview from "./FormulaPreview";
import InsertMenus from "./InsertMenus";
import NumberFormatFields from "./NumberFormatFields";
import useDefinition from "./use-definition";

type ComputedType = ComputedColumn["type"];

const TYPES = [
  "number",
  "string",
  "boolean",
  "date",
  "dateTime",
] as const satisfies ReadonlyArray<ComputedType>;

const getTypeOptions = ({ computedColumnTypes }: DataTableLabels) =>
  TYPES.map((type) => ({ value: type, label: computedColumnTypes[type] }));

type DefinitionState = ReturnType<typeof useDefinition>;

/** The formula with its label, the insert menus, and the live check or the result below. */
function FormulaSection({
  state,
  isLocked,
}: {
  state: DefinitionState;
  isLocked: boolean;
}) {
  const { computedColumnFormula } = useLabels();
  const id = useId();
  const input = useRef<FormulaInputHandle | null>(null);
  const rowId = useTableValue(getPreviewRowId);
  const { formula, messages, definition } = state;
  const [initialText] = useState(formula);
  const hasError = messages.length > 0;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{computedColumnFormula}</Label>
      <FormulaInput
        ref={input}
        id={id}
        aria-describedby={`${id}-check`}
        aria-invalid={hasError || undefined}
        readOnly={isLocked}
        cell={null}
        value={formula}
        initialText={initialText}
        onChange={(text) => state.change({ formula: text })}
        className={OUTLINED_FORMULA}
      />
      <div id={`${id}-check`} aria-live="polite" className="min-h-4 text-xs">
        {messages.map((message) => (
          <p key={message} className="text-stop">
            {message}
          </p>
        ))}
        {hasError || rowId == null ? null : (
          <FormulaPreview
            text={formula}
            cell={{ id: rowId, field: definition.field }}
            numberFormat={state.previewFormat}
          />
        )}
      </div>
      {isLocked ? null : (
        <InsertMenus
          ownField={definition.field}
          onInsert={(text) => input.current?.insert(text)}
        />
      )}
    </div>
  );
}

/** The type of the results, and for numbers how they show. */
function TypeSection({
  state: { definition, change },
  isLocked,
}: {
  state: DefinitionState;
  isLocked: boolean;
}) {
  const labels = useLabels();
  return (
    <>
      <Select<ComputedType>
        label={labels.computedColumnType}
        disabled={isLocked}
        options={getTypeOptions(labels)}
        value={definition.type}
        onChange={(_event, type) => change({ type })}
      />
      {definition.type === "number" ? (
        <NumberFormatFields
          value={definition.numberFormat}
          onChange={(numberFormat) => change({ numberFormat })}
          isLocked={isLocked}
        />
      ) : null}
    </>
  );
}

interface ComputedColumnFormProps {
  title: string;
  /** Null for a new column. */
  saved: ComputedColumn | null;
  /** The place of a new column. Null puts it at the end. */
  columnIndex: number | null;
  /** Keeps what a person typed until they save or cancel. */
  drafts: ColumnDrafts;
}

/** Adds or changes the column as one step for undo. */
function saveDefinition(
  { api }: Table,
  definition: ComputedColumn,
  {
    saved,
    columnIndex,
  }: Pick<ComputedColumnFormProps, "saved" | "columnIndex">,
) {
  if (saved != null) {
    const { field, ...changes } = definition;
    api.updateComputedColumn(field, changes, { undoable: true });
  } else {
    const place = columnIndex == null ? null : { columnIndex };
    api.addComputedColumn(definition, { ...place, undoable: true });
  }
}

/** The fields of a new or an existing computed column, with the buttons that save or discard it. */
export default function ComputedColumnForm(props: ComputedColumnFormProps) {
  const { saved, drafts } = props;
  const table = useTable();
  const labels = useLabels();
  const state = useDefinition(saved, drafts);
  const { definition } = state;
  const isLocked = saved?.editable === false;
  const canSave = state.canSave && !isLocked;

  function save() {
    saveDefinition(table, definition, props);
    state.close();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    if (canSave) save();
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only adds a key to the fields in it.
    <div className="flex flex-col gap-4" onKeyDown={handleKeyDown}>
      <h2 className="font-(weight:--label-weight)">{props.title}</h2>
      {isLocked ? (
        <p className="text-sm text-muted">{labels.computedColumnLocked}</p>
      ) : null}
      <div {...{ [PANEL_FOCUS_ATTRIBUTE]: "" }}>
        <TextField
          label={labels.computedColumnTitle}
          value={state.title}
          readOnly={isLocked}
          autoComplete="off"
          onChange={(event) =>
            state.change({ title: event.currentTarget.value })
          }
        />
      </div>
      <FormulaSection state={state} isLocked={isLocked} />
      <TypeSection state={state} isLocked={isLocked} />
      <TextField
        label={labels.computedColumnDescription}
        value={state.description}
        readOnly={isLocked}
        autoComplete="off"
        onChange={(event) =>
          state.change({ description: event.currentTarget.value })
        }
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button color="secondary" onClick={state.close}>
          {labels.cancel}
        </Button>
        {isLocked ? null : (
          <Button variant="contained" disabled={!canSave} onClick={save}>
            {labels.save}
          </Button>
        )}
      </div>
    </div>
  );
}
