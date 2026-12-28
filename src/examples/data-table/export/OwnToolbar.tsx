import { useEffect, useRef, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  ExportCsvTrigger,
  ExportExcelTrigger,
  Toolbar,
  ToolbarButton,
  useDataTable,
} from "@romardoinog/harmos-ui-data-table";

import { Copy } from "lucide-react";

interface Word {
  id: string;
  english: string;
  tagalog: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Word>> = [
  { field: "english", headerName: "English" },
  { field: "tagalog", headerName: "Tagalog" },
];

const WORDS: ReadonlyArray<Word> = [
  { id: "1", english: "water", tagalog: "tubig" },
  { id: "2", english: "house", tagalog: "bahay" },
  { id: "3", english: "road", tagalog: "daan" },
  { id: "4", english: "friend", tagalog: "kaibigan" },
];

function CopyButton() {
  const api = useDataTable();
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function getTextBlob() {
    // Tabs between the cells, so a spreadsheet takes the text as cells.
    // The method returns a promise, because the table loads the CSV code at the first use.
    const text = await api.getDataAsCsv({ delimiter: "\t" });
    return new Blob([text], { type: "text/plain" });
  }

  async function copy() {
    // The clipboard takes the promise. Safari allows a write only while it handles the press,
    // so a write after the wait can fail.
    const item = new ClipboardItem({ "text/plain": getTextBlob() });
    await navigator.clipboard.write([item]);
    setIsCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIsCopied(false), 2000);
  }

  return (
    <ToolbarButton startIcon={<Copy />} onClick={copy}>
      {isCopied ? "Copied" : "Copy the table"}
    </ToolbarButton>
  );
}

function ExportToolbar() {
  return (
    <Toolbar>
      <ExportCsvTrigger>CSV</ExportCsvTrigger>
      <ExportExcelTrigger>Excel</ExportExcelTrigger>
      <CopyButton />
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: ExportToolbar };

export default function OwnToolbar() {
  return (
    <DataTable
      label="Words"
      rows={WORDS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
