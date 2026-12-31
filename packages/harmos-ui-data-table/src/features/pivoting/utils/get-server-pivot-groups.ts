import { type Table } from "../../../core/table";
import { type ServerPivotColumn } from "../../data-source/types";
import { ROOT_ROW_ID } from "../../rows/types";
import {
  type PivotGroup,
  type PivotLevel,
  sortPivotGroups,
} from "./pivot-groups";
import readPivotKey from "./read-pivot-key";

/**
 * Turns the column groups of a server into the ones of the table. The server has already sorted
 * the groups with a finished title. A group with a row is formatted and sorted here.
 */
export default function getServerPivotGroups(
  table: Table,
  serverColumns: ReadonlyArray<ServerPivotColumn>,
  levels: ReadonlyArray<PivotLevel>,
): Array<PivotGroup> {
  const [level = null, ...innerLevels] = levels;
  const groups: Array<PivotGroup> = [];
  let hasRowGroup = false;
  for (const { group, key, children = [] } of serverColumns) {
    let title = "";
    let value: unknown = null;
    if (typeof group === "string") {
      title = group;
    } else if (level != null) {
      hasRowGroup = true;
      ({ title, value } = readPivotKey(
        table,
        ROOT_ROW_ID,
        group,
        level.column,
      ));
    }
    groups.push({
      key: key ?? title,
      title,
      value,
      rowId: ROOT_ROW_ID,
      children: getServerPivotGroups(table, children, innerLevels),
    });
  }
  if (hasRowGroup && level != null) sortPivotGroups(groups, level);
  return groups;
}
