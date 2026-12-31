import { Button, Stack } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type RowNode,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  number: string;
  status: string;
  customer: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "status", headerName: "Status" },
  { field: "number", headerName: "Order" },
  { field: "customer", headerName: "Customer" },
];

const ORDERS: ReadonlyArray<Order> = [
  { id: "1", number: "A-101", status: "Paid", customer: "Ana Cruz" },
  { id: "2", number: "A-102", status: "Late", customer: "Ben Reyes" },
  { id: "3", number: "A-103", status: "Paid", customer: "Carla Lim" },
  { id: "4", number: "A-104", status: "Late", customer: "Dan Garcia" },
  { id: "5", number: "A-105", status: "Open", customer: "Ella Ramos" },
];

const isLateGroup = (node: RowNode) => node.groupingKey === "Late";

export default function OpenAndClose() {
  const apiRef = useDataTableApiRef<Order>();
  return (
    <>
      <Stack direction="row" spacing={2}>
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.expandAllRows()}
        >
          Open all
        </Button>
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.collapseAllRows()}
        >
          Close all
        </Button>
      </Stack>
      <DataTable
        label="Orders by status"
        apiRef={apiRef}
        rows={ORDERS}
        columns={COLUMNS}
        isGroupExpandedByDefault={isLateGroup}
        initialState={{
          rowGrouping: { model: ["status"] },
          columns: { columnVisibilityModel: { status: false } },
        }}
        hideFooter
      />
    </>
  );
}
