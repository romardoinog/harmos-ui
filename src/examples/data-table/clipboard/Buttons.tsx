import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

import { ClipboardPaste, Copy } from "lucide-react";

interface Shift {
  id: string;
  day: string;
  morning: string;
  evening: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Shift>> = [
  { field: "day", headerName: "Day" },
  { field: "morning", headerName: "Morning", editable: true },
  { field: "evening", headerName: "Evening", editable: true },
];

const SHIFTS: ReadonlyArray<Shift> = [
  { id: "1", day: "Monday", morning: "Ana", evening: "Ben" },
  { id: "2", day: "Tuesday", morning: "Carla", evening: "Dan" },
  { id: "3", day: "Wednesday", morning: "", evening: "" },
  { id: "4", day: "Thursday", morning: "", evening: "" },
];

export default function Buttons() {
  const apiRef = useDataTableApiRef<Shift>();
  const [message, setMessage] = useState("Select cells and click Copy.");

  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      await apiRef.current?.pasteText(text);
    } catch {
      setMessage("The browser did not let the page read the copied text.");
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outlined"
          startIcon={<Copy />}
          onClick={() => apiRef.current?.copySelection()}
        >
          Copy
        </Button>
        <Button
          variant="outlined"
          startIcon={<ClipboardPaste />}
          onClick={paste}
        >
          Paste
        </Button>
      </div>
      <DataTable
        label="Shifts"
        apiRef={apiRef}
        rows={SHIFTS}
        columns={COLUMNS}
        cellSelection
        onClipboardCopy={() => setMessage("Copied. Select a cell to paste.")}
        onClipboardPasteEnd={({ newRows }) =>
          setMessage(`Changed rows: ${newRows.size}`)
        }
        hideFooter
      />
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </>
  );
}
