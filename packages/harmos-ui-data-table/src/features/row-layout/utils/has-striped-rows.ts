import { type Table } from "../../../core/table";
import showsCards from "../../../core/utils/shows-cards";

/** Whether every second row has a stripe. Cards have none, because a line sets them apart. */
export default function hasStripedRows(table: Table): boolean {
  return table.store.getProps().stripedRows === true && !showsCards(table);
}
