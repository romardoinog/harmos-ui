import { useMemo, useState } from "react";
import {
  type DataSource,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Address {
  id: string;
  street: string;
  postcode: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Address>> = [
  { field: "street", headerName: "Street" },
  { field: "postcode", headerName: "Postcode", type: "number" },
];

const ADDRESSES: ReadonlyArray<Address> = Array.from(
  { length: 300 },
  (_, index) => ({
    id: String(index + 1),
    street: `${index + 1} Garden Street`,
    postcode: 1000 + ((index * 11) % 700),
  }),
);

const ROWS_PER_REQUEST: DataTableInitialState = {
  pagination: { paginationModel: { pageSize: 40 } },
};

export default function RequestSize() {
  const [requests, setRequests] = useState<ReadonlyArray<string>>([]);
  const dataSource = useMemo(
    (): DataSource<Address> => ({
      async getRows({ start, end }) {
        const request = `${start + 1} to ${end + 1}`;
        setRequests((earlier) => [...earlier, request].slice(-3));
        await new Promise((resolve) => setTimeout(resolve, 600));
        return {
          rows: ADDRESSES.slice(start, end + 1),
          rowCount: ADDRESSES.length,
        };
      },
    }),
    [],
  );
  return (
    <>
      <p className="w-full text-sm text-muted">
        Last requests: {requests.join(", ")}
      </p>
      <DataTable
        label="Addresses"
        dataSource={dataSource}
        lazyLoading
        lazyLoadingRequestThrottleMs={1000}
        columns={COLUMNS}
        initialState={ROWS_PER_REQUEST}
        height={400}
        disableColumnSorting
        disableColumnFilter
        hideFooter
      />
    </>
  );
}
