import { NARROW_TABLE_WIDTH } from "../../features/row-layout/constants";
import { type Table } from "../table";

/** Whether the table is as narrow as a phone. The width is 0 before the first measure. */
export default function isNarrowTable(table: Table): boolean {
  const { viewportWidth } = table.store.getState();
  return viewportWidth > 0 && viewportWidth < NARROW_TABLE_WIDTH;
}
