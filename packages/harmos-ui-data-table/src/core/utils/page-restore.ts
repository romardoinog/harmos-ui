import { type Table } from "../table";

const restoringTables = new WeakSet<Table>();

/** Whether a restore runs that ends on a saved page, so a new filter or sort must not reset it. */
export function isRestoringPage(table: Table): boolean {
  return restoringTables.has(table);
}

/** Runs a restore whose saved state holds a page. */
export function runPageRestore(table: Table, restore: () => void): void {
  restoringTables.add(table);
  try {
    restore();
  } finally {
    restoringTables.delete(table);
  }
}
