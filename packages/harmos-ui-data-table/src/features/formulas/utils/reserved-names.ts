/**
 * The names that belong to the language, so no function can have one of them. They stand in their
 * own file, so the check of the function names does not bring the parser.
 */
const RESERVED_NAMES: ReadonlySet<string> = new Set([
  "REF",
  "COLUMN",
  "ROW",
  "COLUMN_POSITION",
  "ROW_POSITION",
  "FIELD",
  "RANGE_REF",
  "COLUMN_FROM",
  "ROW_FROM",
  "COLUMN_TO",
  "ROW_TO",
  "FIXED",
  "ANCHOR",
  "COLUMN_VALUES",
  "FORMATTED",
  "TRUE",
  "FALSE",
]);

export default RESERVED_NAMES;
