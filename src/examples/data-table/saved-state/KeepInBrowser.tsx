import { useEffect, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Wine {
  id: string;
  name: string;
  country: string;
  bottles: number;
}

const STORAGE_KEY = "example-table-of-wines";

const COLUMNS: ReadonlyArray<DataTableColumn<Wine>> = [
  { field: "name", headerName: "Wine" },
  { field: "country", headerName: "Country" },
  { field: "bottles", headerName: "Bottles", type: "number" },
];

const WINES: ReadonlyArray<Wine> = [
  { id: "1", name: "Red Hill", country: "Chile", bottles: 24 },
  { id: "2", name: "Stone Bridge", country: "Portugal", bottles: 6 },
  { id: "3", name: "Early Sun", country: "Spain", bottles: 18 },
  { id: "4", name: "Two Rivers", country: "Chile", bottles: 11 },
];

function readState(): DataTableInitialState {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text == null) return {};
    return JSON.parse(text);
  } catch {
    // The browser denies storage, or the text is damaged, so the table starts without it.
    return {};
  }
}

export default function KeepInBrowser() {
  const apiRef = useDataTableApiRef<Wine>();
  const [startState] = useState(readState);

  useEffect(() => {
    const api = apiRef.current;
    if (api == null) return undefined;
    let timer: number | null = null;
    const stop = api.subscribeEvent("stateChange", () => {
      if (timer != null) window.clearTimeout(timer);
      // The state also changes during a scroll, so the table saves after a short break.
      timer = window.setTimeout(() => {
        const changes = api.exportState({ onlyChanges: true });
        const { columns, sorting, density } = changes;
        const state: DataTableInitialState = { columns, sorting, density };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
          // The browser denies storage or it is full, so the state lasts until a reload.
        }
      }, 300);
    });
    return () => {
      if (timer != null) window.clearTimeout(timer);
      stop();
    };
  }, [apiRef]);

  return (
    <DataTable
      label="Wines"
      apiRef={apiRef}
      rows={WINES}
      columns={COLUMNS}
      initialState={startState}
      showToolbar
      hideFooter
    />
  );
}
