import { useTable, useTableValue } from "../../core/table-context";
import { type RowId } from "../../features/rows/types";

/** The content of the open detail panel of a row. */
export default function DetailPanel({ id }: { id: RowId }) {
  const { api } = useTable();
  const row = useTableValue((table) => table.api.getRow(id));
  const getContent = useTableValue(
    ({ store }) => store.getProps().getDetailPanelContent ?? null,
  );
  if (row == null || getContent == null) return null;
  return getContent({ id, row, api });
}
