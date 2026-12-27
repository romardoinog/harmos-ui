import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Visitor {
  id: string;
  name: string;
  badge: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Visitor>> = [
  { field: "name", headerName: "Visitor", editable: true },
  { field: "badge", headerName: "Badge", editable: true },
];

const VISITORS: ReadonlyArray<Visitor> = [
  { id: "1", name: "Hugo Diaz", badge: "V-10" },
  { id: "2", name: "Iris Tan", badge: "V-11" },
  { id: "3", name: "Jon Garcia", badge: "V-12" },
];

const MAX_ROWS = 2;

export default function CheckPaste() {
  const [message, setMessage] = useState(`Paste up to ${MAX_ROWS} rows.`);

  function checkPaste({
    data,
  }: {
    data: ReadonlyArray<ReadonlyArray<string>>;
  }) {
    if (data.length <= MAX_ROWS) {
      setMessage(`Pasted rows: ${data.length}`);
      return;
    }
    setMessage(`The text has ${data.length} rows. Nothing changed.`);
    throw new Error("Too many rows");
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outlined"
          onClick={() => navigator.clipboard.writeText("Kim\nLea\nMarco")}
        >
          Copy three names
        </Button>
        <Button
          variant="outlined"
          onClick={() => navigator.clipboard.writeText("Kim\nLea")}
        >
          Copy two names
        </Button>
      </div>
      <DataTable
        label="Visitors"
        rows={VISITORS}
        columns={COLUMNS}
        cellSelection
        onBeforeClipboardPasteStart={checkPaste}
        hideFooter
      />
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </>
  );
}
