import { type DataTableInitialState } from "../../types/state";

type Check = (value: unknown) => boolean;

const isText: Check = (value) => typeof value === "string";
const isNumber: Check = (value) => Number.isFinite(value);

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function listOf(isItem: Check): Check {
  return (value) => Array.isArray(value) && value.every(isItem);
}

const isList = listOf(() => true);
const isTextList = listOf(isText);

/** Accepts an object whose named keys pass their checks. The other keys do not count. */
function objectWith(checks: Readonly<Record<string, Check>>): Check {
  return (value) =>
    isObject(value) &&
    Object.entries(checks).every(([key, isValid]) =>
      isValid(Reflect.get(value, key)),
    );
}

function optional(isValid: Check): Check {
  return (value) => value == null || isValid(value);
}

/** Accepts an object, or no object, where each named key can be missing. */
function optionalKeys(checks: Readonly<Record<string, Check>>): Check {
  const entries = Object.entries(checks);
  return optional(
    objectWith(
      Object.fromEntries(entries.map(([key, check]) => [key, optional(check)])),
    ),
  );
}

const isFieldList = listOf(objectWith({ field: isText }));

// Null is not valid here, because it would replace the default of the table.
const isPageNumber: Check = (value) => value === undefined || isNumber(value);

/** The shape that each part needs, so that no feature throws. A missing part is a type error here. */
const PART_CHECKS: Readonly<Record<keyof DataTableInitialState, Check>> = {
  columns: optionalKeys({
    columnVisibilityModel: isObject,
    orderedFields: isTextList,
    widths: isObject,
  }),
  pinnedColumns: optionalKeys({ start: isTextList, end: isTextList }),
  sorting: optionalKeys({ sortModel: isFieldList }),
  filter: optionalKeys({
    filterModel: objectWith({
      items: isFieldList,
      quickFilterValues: optional(isList),
    }),
  }),
  pagination: optionalKeys({
    paginationModel: objectWith({ page: isPageNumber, pageSize: isPageNumber }),
    rowCount: isNumber,
    meta: isObject,
  }),
  density: optional(isText),
  detailPanel: optionalKeys({ expandedRowIds: isList }),
  scroll: optionalKeys({ top: isNumber, start: isNumber }),
  rowSelection: optionalKeys({ model: objectWith({ ids: isList }) }),
  rowGrouping: optionalKeys({ model: isTextList }),
  aggregation: optionalKeys({ model: isObject }),
  pivoting: optionalKeys({
    model: objectWith({
      rows: isFieldList,
      columns: isFieldList,
      values: isFieldList,
    }),
  }),
  computedColumns: optionalKeys({
    model: listOf(objectWith({ field: isText, formula: isText })),
  }),
  openPanel: optional(isText),
};

/**
 * Returns a saved state without the parts whose shape does not fit. An app often reads the state
 * from a storage, where an old version or a person can have changed it. Unknown names stay,
 * because the features ignore them.
 *
 * @example
 * dropDamagedState({ density: "compact", sorting: { sortModel: [null] } }) // → { density: "compact" }
 */
export default function dropDamagedState(
  saved: DataTableInitialState | null | undefined,
): DataTableInitialState {
  if (!isObject(saved)) return {};
  const state: DataTableInitialState = { ...saved };
  let key: keyof DataTableInitialState;
  for (key in PART_CHECKS) {
    if (!PART_CHECKS[key](saved[key])) state[key] = undefined;
  }
  return state;
}
