import { type KeyboardEvent, useState } from "react";
import { Typography } from "@romardoinog/harmos-ui";
import {
  type CellParams,
  DataTable,
  type DataTableColumn,
  type TableDomEvent,
} from "@romardoinog/harmos-ui-data-table";

interface Letter {
  id: string;
  sender: string;
  subject: string;
  isStarred: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Letter>> = [
  { field: "sender", headerName: "From" },
  { field: "subject", headerName: "Subject" },
  { field: "isStarred", headerName: "Star", type: "boolean" },
];

const LETTERS: ReadonlyArray<Letter> = [
  { id: "1", sender: "City Library", subject: "New hours", isStarred: false },
  { id: "2", sender: "Ana Cruz", subject: "Garden party", isStarred: true },
  { id: "3", sender: "Bike Shop", subject: "Your invoice", isStarred: false },
];

export default function OwnKey() {
  const [letters, setLetters] = useState(LETTERS);

  function toggleStar(
    { id }: CellParams<Letter>,
    event: KeyboardEvent & TableDomEvent,
  ) {
    if (event.key !== "s" || event.ctrlKey || event.metaKey) return;
    event.defaultTablePrevented = true;
    setLetters((current) =>
      current.map((letter) =>
        letter.id === id ? { ...letter, isStarred: !letter.isStarred } : letter,
      ),
    );
  }

  return (
    <>
      <Typography variant="body2" color="muted">
        Click a cell, then press S.
      </Typography>
      <DataTable
        label="Letters"
        rows={letters}
        columns={COLUMNS}
        onCellKeyDown={toggleStar}
        hideFooter
      />
    </>
  );
}
