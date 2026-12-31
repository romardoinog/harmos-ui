import { type RowGroupingKey, type RowId } from "../../rows/types";

const PREFIX = "harmos-ui-data-table";

/**
 * Returns the id of a group that has no row of the app. It depends only on the path, so a group
 * stays open when the rows change.
 *
 * @example
 * getGroupId([["country", "PH"]]) // → 'harmos-ui-data-table-group:[["country","PH"]]'
 */
export function getGroupId(
  path: ReadonlyArray<string | readonly [string, RowGroupingKey]>,
): string {
  return `${PREFIX}-group:${JSON.stringify(path)}`;
}

/** Returns the id of the row with the aggregated values of a group. */
export function getFooterId(groupId: RowId): string {
  return `${PREFIX}-footer:${JSON.stringify(groupId)}`;
}

/** Returns the id of a row that the server has, but that is not loaded yet. */
export function getSkeletonId(parentId: RowId, index: number): string {
  return `${PREFIX}-skeleton:${JSON.stringify([parentId, index])}`;
}
