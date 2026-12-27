import { useMemo, useState } from "react";
import {
  ActionsCell,
  ActionsCellItem,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

import { Pin, PinOff } from "lucide-react";

interface Note {
  id: string;
  title: string;
  changed: string;
}

const NOTES: ReadonlyArray<Note> = [
  { id: "1", title: "Shopping list", changed: "Today" },
  { id: "2", title: "Meeting with the bank", changed: "Yesterday" },
  { id: "3", title: "Wifi for guests", changed: "2 March" },
  { id: "4", title: "Books to read", changed: "18 February" },
];

export default function PinButton() {
  const [pinnedIds, setPinnedIds] = useState<ReadonlySet<string>>(
    () => new Set(["3"]),
  );

  const columns = useMemo<ReadonlyArray<DataTableColumn<Note>>>(() => {
    function togglePin(id: string) {
      setPinnedIds((ids) => {
        const nextIds = new Set(ids);
        if (!nextIds.delete(id)) nextIds.add(id);
        return nextIds;
      });
    }
    return [
      { field: "title", headerName: "Note" },
      { field: "changed", headerName: "Changed", sortable: false },
      {
        field: "actions",
        headerName: "Actions",
        type: "actions",
        width: 100,
        renderCell: (params) => {
          const isPinned = params.rowNode.type === "pinnedRow";
          return (
            <ActionsCell {...params}>
              <ActionsCellItem
                label={isPinned ? "Unpin" : "Pin"}
                icon={isPinned ? <PinOff /> : <Pin />}
                onClick={() => togglePin(params.row.id)}
              />
            </ActionsCell>
          );
        },
      },
    ];
  }, []);

  const { rows, pinnedRows } = useMemo(
    () => ({
      rows: NOTES.filter(({ id }) => !pinnedIds.has(id)),
      pinnedRows: { top: NOTES.filter(({ id }) => pinnedIds.has(id)) },
    }),
    [pinnedIds],
  );

  return (
    <DataTable
      label="Notes"
      rows={rows}
      columns={columns}
      pinnedRows={pinnedRows}
      hideFooter
    />
  );
}
