import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type DataTableColumn } from "../../../types/column";
import {
  type ComputedColumn,
  type ComputedColumnsModel,
} from "../../computed-columns/types";
import { type ParsedFormula } from "../nodes";
import { type FormulaError } from "../types";
import checkRowFormula, { isCircular } from "./check-row-formula";
import { createFormulaError } from "./formula-values";
import getFunctionMap, { type FormulaFunctionMap } from "./get-function-map";
import parseFormula from "./parse-formula";
import { hasFormulaRows } from "./select-formula-rows";

/** A computed column. The error stands in each of its cells. */
export interface ComputedFormula {
  definition: ComputedColumn;
  error: FormulaError | null;
}

/** Everything about the formulas of a table that does not depend on its rows. */
export interface FormulaDefinitions {
  functions: FormulaFunctionMap;
  /** Whether a formula can say `B2`. */
  isA1: boolean;
  /** The columns that a formula can read. */
  fields: ReadonlySet<string>;
  /** The columns whose cells can hold a formula. */
  cellFields: ReadonlySet<string>;
  /** The columns whose cells hold the value of the row, so the rows alone show a change. */
  plainFields: ReadonlySet<string>;
  computed: ReadonlyMap<string, ComputedFormula>;
  /** Parses each text once. */
  parse: (source: string) => ParsedFormula | FormulaError;
}

const NO_COLUMNS: ReadonlyArray<DataTableColumn> = [];
const NO_MODEL: ComputedColumnsModel = [];

function createParser(isA1: boolean): FormulaDefinitions["parse"] {
  const parsedBySource = new Map<string, ParsedFormula | FormulaError>();
  return (source) => {
    const known = parsedBySource.get(source);
    if (known != null) return known;
    const parsed = parseFormula(source, isA1);
    parsedBySource.set(source, parsed);
    return parsed;
  };
}

/** Leaves out the computed columns that a column of the app hides, and the ones that repeat. */
function listComputedColumns(
  model: ComputedColumnsModel,
  appColumns: ReadonlyArray<DataTableColumn>,
) {
  const computed = new Map<string, ComputedColumn>();
  const appFields = new Set<string>();
  for (const { field } of appColumns) appFields.add(field);
  for (const definition of model) {
    const { field } = definition;
    if (!appFields.has(field) && !computed.has(field)) {
      computed.set(field, definition);
    }
  }
  return computed;
}

function checkComputedColumns(
  computed: ReadonlyMap<string, ComputedColumn>,
  options: Pick<FormulaDefinitions, "fields" | "functions" | "parse">,
) {
  const formulas = new Map<string, ParsedFormula | FormulaError>();
  for (const [field, { formula }] of computed) {
    formulas.set(field, options.parse(formula));
  }
  const checked = new Map<string, ComputedFormula>();
  for (const [field, definition] of computed) {
    let error: FormulaError | null = null;
    if (isCircular(field, formulas)) {
      error = createFormulaError("#CYCLE!", "The formula reads its own cell.", {
        name: "ownCell",
      });
    } else {
      const parsed = options.parse(definition.formula);
      error = checkRowFormula(parsed, options)[0] ?? null;
    }
    checked.set(field, { definition, error });
  }
  return checked;
}

/** Returns the formulas of the columns. They stay the same object until a prop or a model changes. */
const selectFormulaDefinitions = createSelector(
  (table: Table) => {
    const props = table.store.getProps();
    const hasRows = hasFormulaRows(table);
    const hasModel = hasRows && props.disableComputedColumns !== true;
    return {
      columns: hasRows ? table.selectors.sourceColumns() : NO_COLUMNS,
      appColumns: props.columns,
      model: hasModel ? table.api.getComputedColumns() : NO_MODEL,
      formulaFunctions: props.formulaFunctions,
      hasCellFormulas: props.disableFormulas !== true,
      isA1Notation: props.formulaA1Notation === true,
      isTree: props.treeData === true,
    };
  },
  (input): FormulaDefinitions => {
    const functions = getFunctionMap(input.formulaFunctions);
    const isA1 = input.isA1Notation && input.hasCellFormulas;
    const definitions = listComputedColumns(input.model, input.appColumns);
    const fields = new Set(definitions.keys());
    const cellFields = new Set<string>();
    const plainFields = new Set<string>();
    for (const { field, allowFormulas, valueGetter } of input.columns) {
      fields.add(field);
      const isOwnValue = allowFormulas !== true && valueGetter == null;
      // In a tree, the cell of a parent can hold a total of the rows below it.
      if (isOwnValue && !input.isTree && !definitions.has(field)) {
        plainFields.add(field);
      }
      if (!input.hasCellFormulas || allowFormulas !== true) continue;
      if (!definitions.has(field)) cellFields.add(field);
    }
    const parse = createParser(isA1);
    const computed = checkComputedColumns(definitions, {
      fields,
      functions,
      parse,
    });
    return {
      functions,
      isA1,
      fields,
      cellFields,
      plainFields,
      computed,
      parse,
    };
  },
);

export default selectFormulaDefinitions;
