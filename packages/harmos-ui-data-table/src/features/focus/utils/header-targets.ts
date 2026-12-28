import { type Table } from "../../../core/table";
import isTitleDrawn from "../../../core/utils/is-title-drawn";
import { type FocusTarget } from "../types";
import getFocusGrid from "./get-focus-grid";

export type HeaderTarget = Exclude<FocusTarget, { kind: "cell" }>;

/** Whether two neighbour columns stand under the same group title. */
function sharesGroup(table: Table, level: number, a: string, b: string) {
  const { byField } = table.selectors.columns();
  if (byField.get(a)?.pinnedSide !== byField.get(b)?.pinnedSide) return false;
  const pathA = table.api.getColumnGroupPath(a);
  const pathB = table.api.getColumnGroupPath(b);
  for (let i = 0; i <= level; i++) if (pathA[i] !== pathB[i]) return false;
  return true;
}

/** Returns the group title above a column, or null if the column has none on that level. */
function getGroupTarget(
  table: Table,
  level: number,
  field: string,
): HeaderTarget | null {
  if (table.api.getColumnGroupPath(field)[level] === undefined) return null;
  const { fields } = getFocusGrid(table);
  let first = field;
  for (let i = fields.indexOf(field) - 1; i >= 0; i--) {
    const before = fields[i];
    if (before === undefined || !sharesGroup(table, level, before, field)) {
      break;
    }
    first = before;
  }
  return { kind: "columnGroup", level, field: first };
}

/**
 * Returns a title as the table draws it now, or null if it draws none. A group answers with its
 * first column, which changes when the columns move.
 */
export function getDrawnTitle(
  table: Table,
  target: HeaderTarget,
): HeaderTarget | null {
  if (!isTitleDrawn(table, target)) return null;
  if (target.kind !== "columnGroup") return target;
  return getGroupTarget(table, target.level, target.field);
}

/** Lists the drawn titles above a column, from the top to the bottom. */
export function getHeaderChain(
  table: Table,
  field: string,
): ReadonlyArray<HeaderTarget> {
  const targets: Array<HeaderTarget> = [];
  const levels = table.api.getColumnGroupPath(field).length;
  for (let level = 0; level < levels; level++) {
    targets.push({ kind: "columnGroup", level, field });
  }
  targets.push({ kind: "header", field }, { kind: "headerFilter", field });

  const chain: Array<HeaderTarget> = [];
  for (const target of targets) {
    const drawn = getDrawnTitle(table, target);
    if (drawn != null) chain.push(drawn);
  }
  return chain;
}

/** Returns the first drawn title or filter from a column index on, in one direction. */
export function findTitle(
  table: Table,
  kind: "header" | "headerFilter",
  startIndex: number,
  step: 1 | -1,
): HeaderTarget | null {
  const { fields } = getFocusGrid(table);
  for (let i = startIndex; i >= 0 && i < fields.length; i += step) {
    const target = { kind, field: fields[i] ?? "" };
    if (isTitleDrawn(table, target)) return target;
  }
  return null;
}

/** Returns the next title in the same row of titles. */
export function getHeaderNeighbour(
  table: Table,
  from: HeaderTarget,
  step: 1 | -1,
): HeaderTarget | null {
  const { fields } = getFocusGrid(table);
  let index = fields.indexOf(from.field);
  if (index === -1) return null;
  if (from.kind !== "columnGroup") {
    return findTitle(table, from.kind, index + step, step);
  }
  const ownField = getGroupTarget(table, from.level, from.field)?.field;
  for (index += step; index >= 0 && index < fields.length; index += step) {
    const field = fields[index];
    if (field === undefined) return null;
    const target = getGroupTarget(table, from.level, field);
    // Not by the group, because a column between two parts of it gives each part its own title.
    if (target != null && target.field !== ownField) return target;
  }
  return null;
}

/** Lists every title for the Tab key: the groups level by level, the titles, then the filters. */
export function getHeaderTargets(table: Table): ReadonlyArray<HeaderTarget> {
  const { fields } = getFocusGrid(table);
  const groups: Array<Array<HeaderTarget>> = [];
  const titles: Array<HeaderTarget> = [];
  const filters: Array<HeaderTarget> = [];
  for (const field of fields) {
    for (const target of getHeaderChain(table, field)) {
      if (target.kind === "header") titles.push(target);
      else if (target.kind === "headerFilter") filters.push(target);
      else if (target.field === field) {
        // Only the first column of a group adds the title.
        const level = groups[target.level] ?? [];
        level.push(target);
        groups[target.level] = level;
      }
    }
  }
  return [...groups.flat(), ...titles, ...filters];
}
