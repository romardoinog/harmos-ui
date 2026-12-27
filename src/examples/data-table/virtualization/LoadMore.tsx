import { useState } from "react";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface LogEntry {
  id: number;
  time: string;
  text: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<LogEntry>> = [
  { field: "time", headerName: "Time", width: 120, sortable: false },
  { field: "text", headerName: "Entry", flex: 1, sortable: false },
];

const TOTAL = 100;
const STEP = 20;

function createEntries(start: number): ReadonlyArray<LogEntry> {
  return Array.from({ length: STEP }, (_, index) => {
    const id = start + index + 1;
    const minutes = String(id % 60).padStart(2, "0");
    return { id, time: `09:${minutes}`, text: `Door ${(id % 6) + 1} opened` };
  });
}

/** Stands for the request to your server. It returns the rows after `start`. */
async function loadEntries(start: number) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return createEntries(start);
}

const FIRST_ENTRIES = createEntries(0);

export default function LoadMore() {
  const [entries, setEntries] = useState(FIRST_ENTRIES);
  const [isLoading, setIsLoading] = useState(false);

  async function loadNext() {
    if (isLoading || entries.length >= TOTAL) return;
    setIsLoading(true);
    const nextEntries = await loadEntries(entries.length);
    setEntries([...entries, ...nextEntries]);
    setIsLoading(false);
  }

  return (
    <DataTable
      label="Log"
      rows={entries}
      columns={COLUMNS}
      height={400}
      pagination={false}
      loading={isLoading}
      onRowsScrollEnd={loadNext}
      scrollEndThreshold={200}
    />
  );
}
