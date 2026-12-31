import { useEffect, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type SortModel,
} from "@romardoinog/harmos-ui-data-table";

interface Hotel {
  id: string;
  name: string;
  rooms: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Hotel>> = [
  { field: "name", headerName: "Hotel", sortable: false },
  { field: "rooms", headerName: "Rooms", type: "number" },
];

const HOTELS: ReadonlyArray<Hotel> = [
  { id: "1", name: "Garden Inn", rooms: 48 },
  { id: "2", name: "Bay View", rooms: 210 },
  { id: "3", name: "Old Mill", rooms: 16 },
  { id: "4", name: "Station Hotel", rooms: 95 },
];

const NO_HOTELS: ReadonlyArray<Hotel> = [];

/** Stands for the request to your server. */
async function queryHotels(sortModel: SortModel) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const [sortItem = null] = sortModel;
  if (sortItem == null) return HOTELS;
  const sign = sortItem.sort === "asc" ? 1 : -1;
  return HOTELS.toSorted((a, b) => (a.rooms - b.rooms) * sign);
}

export default function ServerSort() {
  const [sortModel, setSortModel] = useState<SortModel>([]);
  const [answer, setAnswer] = useState<{
    sortModel: SortModel;
    rows: ReadonlyArray<Hotel>;
  } | null>(null);

  useEffect(() => {
    let isCurrent = true;
    async function load() {
      const rows = await queryHotels(sortModel);
      // A newer sort makes this answer old.
      if (isCurrent) setAnswer({ sortModel, rows });
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [sortModel]);

  return (
    <DataTable
      label="Hotels"
      rows={answer?.rows ?? NO_HOTELS}
      columns={COLUMNS}
      sortingMode="server"
      sortModel={sortModel}
      onSortModelChange={setSortModel}
      loading={answer?.sortModel !== sortModel}
      loadingRowCount={4}
      hideFooter
    />
  );
}
