import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";
import { type EditCellProps } from "../types";
import checkDraft from "./check-draft";
import createDebouncer from "./create-debouncer";
import { getDraft, getRowDrafts, removeDrafts, setDrafts } from "./draft-state";
import {
  getValueToSave,
  isUnfitNumber,
  parseEnteredValue,
} from "./entered-values";
import isSameValue from "./is-same-value";

/** The value that a person entered in a cell. */
export interface EnteredValue {
  id: RowId;
  field: string;
  value: unknown;
}

/** The values that a person entered and that are not saved yet. */
export interface Drafts {
  open: (id: RowId, fields: ReadonlyArray<string>) => void;
  /** Parses and checks a value. Resolves with false if it is not valid. */
  enter: (entered: EnteredValue, debounceMs?: number) => Promise<boolean>;
  /**
   * Waits for each value and each check. Resolves with false if a value is not valid, also for a
   * text in a number column, which gets its error here.
   */
  settle: (id: RowId, fields: ReadonlyArray<string>) => Promise<boolean>;
  /** Without a field, it throws every draft of the row away. */
  drop: (id: RowId, field: string | null) => void;
  /** Leaves out what a person did not change. */
  getChangedValues: (
    id: RowId,
    fields: ReadonlyArray<string>,
  ) => Readonly<Record<string, unknown>>;
}

function getKey(id: RowId, field: string) {
  return JSON.stringify([String(id), field]);
}

/** Returns what the editor of a cell starts with: the text of a formula, or the value. */
function getStartValue({ api }: Table, id: RowId, field: string): unknown {
  if (api.getColumn(field)?.allowFormulas === true) {
    const formula = api.getFormulaResult(id, field);
    if (formula != null)
      return api.toShownFormula(formula.source, { id, field });
  }
  return api.getCellValue(id, field);
}

/** Returns the draft of an entered value. If `valueParser` throws, the draft keeps what was typed. */
function createDraft(
  table: Table,
  column: ColumnState,
  row: object,
  entered: unknown,
): EditCellProps {
  try {
    return { value: parseEnteredValue(table, column, row, entered) };
  } catch {
    return { value: entered, error: true };
  }
}

/**
 * Whether a draft can be saved. A text in a number column gets its error only now, because `-` is
 * the start of a number while a person types. What the person did not change is not checked.
 */
function checkBeforeSave(
  table: Table,
  { id, field }: { id: RowId; field: string },
  startValue: unknown,
): boolean {
  const draft = getDraft(table, id, field);
  const column = table.api.getColumn(field);
  if (draft == null || draft.error || draft.isProcessingProps) return false;
  if (column == null || !isUnfitNumber(table, column, draft.value)) return true;
  if (isSameValue(draft.value, startValue)) return true;
  setDrafts(table, id, { [field]: { ...draft, error: true } });
  return false;
}

/** Stores the entered values. In row mode, each value also checks the other fields again. */
function createEntry(table: Table) {
  const checks = new Map<string, Promise<boolean>>();

  async function check(id: RowId, field: string, hasChanged: boolean) {
    const isValid = await checkDraft(table, { id, field }, hasChanged);
    // The result of the newest check counts for the older ones too.
    return isValid ?? checks.get(getKey(id, field)) ?? false;
  }

  function runCheck(id: RowId, field: string, hasChanged: boolean) {
    const running = check(id, field, hasChanged);
    checks.set(getKey(id, field), running);
    return running;
  }

  return {
    checks,
    async store({ id, field, value: entered }: EnteredValue) {
      const row = table.api.getRow(id);
      const draft = getDraft(table, id, field);
      const column = table.api.getColumn(field);
      if (row == null || draft == null || column == null) return false;
      const next = createDraft(table, column, row, entered);
      setDrafts(table, id, { [field]: next });
      const isValid = runCheck(id, field, !Object.is(next.value, draft.value));
      if (table.store.getProps().editMode === "row") {
        for (const other in getRowDrafts(table, id)) {
          if (other !== field) runCheck(id, other, false);
        }
      }
      return isValid;
    },
  };
}

/** Creates the drafts of a table, with their checks. */
export default function createDrafts(table: Table): Drafts {
  const startValues = new Map<string, unknown>();
  const debouncer = createDebouncer();
  const { checks, store } = createEntry(table);

  return {
    open(id, fields) {
      const drafts: Record<string, EditCellProps> = {};
      for (const field of fields) {
        const value = getStartValue(table, id, field);
        startValues.set(getKey(id, field), value);
        drafts[field] = { value };
      }
      setDrafts(table, id, drafts);
    },
    enter(entered, debounceMs = 0) {
      const key = getKey(entered.id, entered.field);
      debouncer.cancel(key);
      if (debounceMs <= 0) return store(entered);
      return debouncer.wait(key, debounceMs, () => store(entered));
    },
    async settle(id, fields) {
      const keys = fields.map((field) => getKey(id, field));
      for (const key of keys) debouncer.flush(key);
      await Promise.all(keys.map((key) => checks.get(key)));
      let isValid = true;
      // Each wrong field gets its error, so the loop does not stop at the first one.
      for (const field of fields) {
        const startValue = startValues.get(getKey(id, field));
        if (!checkBeforeSave(table, { id, field }, startValue)) isValid = false;
      }
      return isValid;
    },
    drop(id, field) {
      const drafts = getRowDrafts(table, id);
      if (drafts == null) return;
      for (const name of field == null ? Object.keys(drafts) : [field]) {
        const key = getKey(id, name);
        debouncer.cancel(key);
        checks.delete(key);
        startValues.delete(key);
      }
      removeDrafts(table, id, field);
    },
    getChangedValues(id, fields) {
      const values: Record<string, unknown> = {};
      for (const field of fields) {
        const draft = getDraft(table, id, field);
        const column = table.api.getColumn(field);
        if (draft == null || column == null) continue;
        if (isSameValue(draft.value, startValues.get(getKey(id, field))))
          continue;
        values[field] = getValueToSave(table, id, column, draft.value);
      }
      return values;
    },
  };
}
