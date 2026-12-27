/** The field of the column with the checkboxes. */
export const CHECK_FIELD = "__check__";

/** The field of the column that opens the detail panels. */
export const DETAIL_FIELD = "__detail__";

/** The field of the column with the handles to drag a row. */
export const REORDER_FIELD = "__reorder__";

const GROUPING_PREFIX = "__group_";

/**
 * Returns the field of the column that shows one level of the groups, for a table with one
 * column per level. A table with one column for all levels uses `GROUPING_FIELD`.
 *
 * @example
 * getGroupingField("country") // → "__group_country__"
 */
export function getGroupingField(field: string): string {
  return `${GROUPING_PREFIX}${field}__`;
}

/** Whether a field is the one of a column that shows the tree or the groups. */
export function isGroupingField(field: string): boolean {
  // `GROUPING_FIELD` starts with the same text.
  return field.startsWith(GROUPING_PREFIX);
}
