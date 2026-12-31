import { type Table } from "../../core/table";
import { type TextSpan } from "../../features/formulas/nodes";
import { toColumnLetters } from "../../features/formulas/utils/column-letters";
import { printReference } from "../../features/formulas/utils/formula-text";
import selectFormulaDefinitions, {
  type FormulaDefinitions,
} from "../../features/formulas/utils/select-formula-definitions";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";
import { tokenizeDraft } from "./find-references";

/** One entry of the list below a formula field. */
export interface Suggestion {
  /** What the person sees and what the search compares. */
  name: string;
  /** What stands in the formula after the choice. */
  insert: string;
  detail: string | null;
  /** Whether the text still needs something behind it, for example the `2` of `B2`. */
  isPart?: boolean;
}

/** What helps a person at the caret. The span is the word that a suggestion replaces. */
export interface FormulaHelp extends TextSpan {
  suggestions: ReadonlyArray<Suggestion>;
  /** The arguments of the call around the caret. */
  signature: string | null;
}

const MAX_SUGGESTIONS = 20;
const WORD_BEFORE = /[\p{L}_][\p{L}\p{N}_]*$/u;
const WORD_AFTER = /^[\p{L}\p{N}_]*/u;
const CONSTANTS = ["TRUE", "FALSE"];
const CELL_CALLS = ["REF", "RANGE_REF", "COLUMN_VALUES", "FORMATTED"];

/** Returns the names of the calls that are still open at the end of a text, from outside in. */
export function getOpenCalls(
  text: string,
  isA1: boolean,
): ReadonlyArray<string> {
  const tokens = tokenizeDraft(text, isA1) ?? [];
  const calls: Array<string> = [];
  for (let i = 0, len = tokens.length; i < len; i++) {
    const token = tokens[i];
    if (token?.kind !== "sign") continue;
    const before = tokens[i - 1];
    // A bracket without a name also counts, so its end does not close the call around it.
    if (token.sign === "(") {
      calls.push(before?.kind === "word" ? before.text.toUpperCase() : "");
    } else if (token.sign === ")") calls.pop();
  }
  return calls;
}

function getSignature(
  calls: ReadonlyArray<string>,
  { functions }: FormulaDefinitions,
) {
  const definition = functions.get(calls.at(-1) ?? "");
  if (definition == null) return null;
  return definition.signature ?? `${definition.functionName}(…)`;
}

/** Lists everything that a formula can use, the most likely part first. */
function listNames(
  table: Table,
  { functions, fields, isA1 }: FormulaDefinitions,
  cellField: string | null,
) {
  const list: Array<Suggestion> = [];
  for (const field of fields) {
    const column = table.api.getColumn(field);
    if (column?.type === "actions" || field === cellField) continue;
    const title = column?.headerName ?? field;
    const insert = printReference({ kind: "field", field });
    list.push({ name: field, insert, detail: title === field ? null : title });
  }
  for (const [name, { description = null }] of functions) {
    list.push({ name, insert: `${name}(`, detail: description });
  }
  // The formula of a computed column has no cell, and it reads no other row.
  if (cellField != null && isA1) {
    selectFormulaView(table).fields.forEach((field, index) => {
      const name = toColumnLetters(index + 1);
      const detail = table.api.getColumn(field)?.headerName ?? field;
      list.push({ name, insert: name, detail, isPart: true });
    });
  }
  if (cellField != null) {
    for (const name of CELL_CALLS) {
      list.push({ name, insert: `${name}(`, detail: null });
    }
  }
  for (const name of CONSTANTS) list.push({ name, insert: name, detail: null });
  return list;
}

/** Puts the names that start with the word in front of the ones that only contain it. */
function findMatches(list: ReadonlyArray<Suggestion>, word: string) {
  const search = word.toLowerCase();
  const starts: Array<Suggestion> = [];
  const others: Array<Suggestion> = [];
  for (const suggestion of list) {
    const { name, insert, detail, isPart = false } = suggestion;
    // A complete word needs no list, and the list would take the Enter that saves the cell.
    if (insert === word && !isPart) return [];
    if (name.toLowerCase().startsWith(search)) starts.push(suggestion);
    else if (`${name} ${detail ?? ""}`.toLowerCase().includes(search)) {
      others.push(suggestion);
    }
  }
  return [...starts, ...others].slice(0, MAX_SUGGESTIONS);
}

/** Returns the suggestions and the signature for the caret in a formula. Null without a formula. */
export default function getFormulaHelp(
  table: Table,
  text: string,
  caret: number,
  cellField: string | null,
): FormulaHelp | null {
  if (!text.startsWith("=") || caret < 1) return null;
  const definitions = selectFormulaDefinitions(table);
  const before = text.slice(0, caret);
  const word = WORD_BEFORE.exec(before)?.[0] ?? "";
  const rest = WORD_AFTER.exec(text.slice(caret))?.[0] ?? "";
  const start = caret - word.length;
  const end = caret + rest.length;
  const isInText = tokenizeDraft(before, definitions.isA1) == null;
  // The `e5` of `1e5` is no word, and the name of a call is complete.
  const isName = !/[\d.$]/.test(text.charAt(start - 1)) && text[end] !== "(";
  const hasWord = word !== "" && !isInText && isName;
  const calls = getOpenCalls(before, definitions.isA1);
  return {
    start,
    end,
    signature: getSignature(calls, definitions),
    suggestions: hasWord
      ? findMatches(listNames(table, definitions, cellField), word)
      : [],
  };
}
