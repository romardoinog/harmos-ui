import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  type DataSource,
  type DataSourceCache,
  DataTable,
  type DataTableColumn,
  type GetRowsResponse,
} from "@romardoinog/harmos-ui-data-table";

interface Country {
  id: string;
  name: string;
  capital: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Country>> = [
  { field: "name", headerName: "Country" },
  { field: "capital", headerName: "Capital" },
];

const COUNTRIES: ReadonlyArray<Country> = [
  { id: "ph", name: "Philippines", capital: "Manila" },
  { id: "jp", name: "Japan", capital: "Tokyo" },
  { id: "pe", name: "Peru", capital: "Lima" },
  { id: "ke", name: "Kenya", capital: "Nairobi" },
];

/** Stands for your server. */
const COUNTRY_SOURCE: DataSource<Country> = {
  async getRows() {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    return { rows: COUNTRIES, rowCount: COUNTRIES.length };
  },
};

// It stands outside of the component, so it is still there after the table closes.
const answers = new Map<string, GetRowsResponse>();

const LASTING_CACHE: DataSourceCache = {
  get: (params) => answers.get(JSON.stringify(params)) ?? null,
  set: (params, response) => {
    answers.set(JSON.stringify(params), response);
  },
  clear: () => answers.clear(),
};

export default function OwnCache() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? "Close the table" : "Open the table"}
      </Button>
      {isOpen ? (
        <DataTable
          label="Countries"
          dataSource={COUNTRY_SOURCE}
          dataSourceCache={LASTING_CACHE}
          loadingRowCount={4}
          columns={COLUMNS}
          disableColumnSorting
          disableColumnFilter
          hideFooter
        />
      ) : null}
    </>
  );
}
