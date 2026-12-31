# Harmos UI data table examples

Copy the example that is closest to your screen, then change the content. No example sets a colour, a corner or a font.

## A list with actions

- The page keeps the rows in its state, so the delete changes that state and not the table.
- A click on a row opens its details, so the selection is off. The menu of the row has the same action, for a person who does not know that a row opens.
- The delete asks first, in an `AlertDialog`.
- `status` is a `singleSelect`, so its filter offers the three choices. `renderCell` shows it as a `Chip`.
- The `Drawer` has no padding by default. Set `--drawer-padding: 1.5rem` once, in the `@theme` block of the app.
- The column with the actions is pinned, so it stays in view if the columns need a scroll to the side.
- `openOrder` and `orderToDelete` keep their order after the close. Without it, the `Drawer` and the `AlertDialog` would be empty while they fade out.

```tsx
import { useMemo, useState } from "react";
import {
  AlertDialog,
  Button,
  Chip,
  Container,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Drawer,
  Stack,
  Typography,
  useSnackbar,
} from "@romardoinog/harmos-ui";
import {
  ActionsCell,
  ActionsCellItem,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  customer: string;
  total: number;
  status: "paid" | "open" | "late";
  orderedOn: Date;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const STATUSES = [
  { value: "paid", label: "Paid" },
  { value: "open", label: "Open" },
  { value: "late", label: "Late" },
];

const STATUS_COLORS = {
  paid: "success",
  open: "info",
  late: "error",
} as const satisfies Record<Order["status"], string>;

const DATA_COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    valueFormatter: (value) =>
      value == null ? "" : PESOS.format(Number(value)),
  },
  {
    field: "status",
    headerName: "Status",
    type: "singleSelect",
    valueOptions: STATUSES,
    renderCell: ({ row, formattedValue }) => (
      <Chip
        label={formattedValue}
        color={STATUS_COLORS[row.status]}
        size="small"
      />
    ),
  },
  { field: "orderedOn", headerName: "Ordered on", type: "date" },
];

const START: DataTableInitialState = {
  sorting: { sortModel: [{ field: "orderedOn", sort: "desc" }] },
  pinnedColumns: { end: ["actions"] },
};

const TEXTS = { noRows: "No orders yet." };

export default function OrdersPage({
  firstOrders,
}: {
  firstOrders: ReadonlyArray<Order>;
}) {
  const [orders, setOrders] = useState(firstOrders);
  const [openOrder, setOpenOrder] = useState<Order | null>(null);
  const [areDetailsOpen, setAreDetailsOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  const columns = useMemo<ReadonlyArray<DataTableColumn<Order>>>(
    () => [
      ...DATA_COLUMNS,
      {
        field: "actions",
        headerName: "Actions",
        type: "actions",
        width: 100,
        renderCell: (params) => (
          <ActionsCell {...params}>
            <ActionsCellItem
              label={`Open the order of ${params.row.customer}`}
              showInMenu
              onClick={() => {
                setOpenOrder(params.row);
                setAreDetailsOpen(true);
              }}
            />
            <ActionsCellItem
              label={`Delete the order of ${params.row.customer}`}
              showInMenu
              onClick={() => {
                setOrderToDelete(params.row);
                setIsDeleteOpen(true);
              }}
            />
          </ActionsCell>
        ),
      },
    ],
    [],
  );

  function deleteOrder() {
    if (orderToDelete == null) return;
    setOrders((current) => current.filter(({ id }) => id !== orderToDelete.id));
    setIsDeleteOpen(false);
    enqueueSnackbar({ message: "Order deleted", severity: "success" });
  }

  return (
    <Container className="py-8" render={<main />}>
      <Stack spacing={6}>
        <Typography variant="h4" render={<h1 />}>
          Orders
        </Typography>
        <DataTable
          label="Orders"
          rows={orders}
          columns={columns}
          initialState={START}
          localeText={TEXTS}
          rowSelection={false}
          showToolbar
          onRowClick={({ row }) => {
            setOpenOrder(row);
            setAreDetailsOpen(true);
          }}
        />
      </Stack>
      <Drawer
        anchor="right"
        open={areDetailsOpen}
        onClose={() => setAreDetailsOpen(false)}
        aria-label="Order"
      >
        <Stack spacing={2}>
          <Typography variant="h6" render={<h2 />}>
            {openOrder?.customer}
          </Typography>
          <Typography>{PESOS.format(openOrder?.total ?? 0)}</Typography>
        </Stack>
      </Drawer>
      <AlertDialog open={isDeleteOpen} onClose={() => setIsDeleteOpen(false)}>
        <DialogTitle>Delete this order?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The order of {orderToDelete?.customer} is gone for good.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={deleteOrder}>
            Delete
          </Button>
        </DialogActions>
      </AlertDialog>
    </Container>
  );
}
```

## Rows from a server

- `getRows` gets everything that the server needs. Send `sortModel` and `filterModel` as JSON, and let the server check them. The words of the search box are in `filterModel.quickFilterValues`.
- `start` and `end` are the first and the last row, and both are part of the answer. `end` is `Number.MAX_SAFE_INTEGER` if the table asks for every row.
- Cap the range on the server, so one request cannot read a whole table.
- Pass the `signal` to `fetch`. The table aborts it when a new sort, a new filter or a new page replaces the request.
- Return the rows of that range, and the number of all rows in `rowCount`.
- The table shows the loading state, the error with "Try again", and it keeps each answer for 5 minutes. Write no `useEffect` for it.
- Throw an error if the answer is not good. Without it, the table shows an empty list.
- JSON has no dates. Turn each text into a `Date` in one place, before the table gets the rows.
- Turn off what the server cannot handle: the sort or the filter of a column, the groups and the pivot.

```tsx
import {
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Customer {
  id: string;
  name: string;
  city: string;
  joinedOn: Date;
}

interface CustomerAnswer {
  rows: ReadonlyArray<Omit<Customer, "joinedOn"> & { joinedOn: string }>;
  total: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Customer>> = [
  { field: "name", headerName: "Name", flex: 2 },
  { field: "city", headerName: "City", flex: 1 },
  {
    field: "joinedOn",
    headerName: "Joined on",
    type: "date",
    filterable: false,
  },
];

const CUSTOMERS: DataSource<Customer> = {
  async getRows({ sortModel, filterModel, start, end }, { signal }) {
    const query = new URLSearchParams({
      sort: JSON.stringify(sortModel),
      filter: JSON.stringify(filterModel),
      start: String(start),
      end: String(end),
    });
    const response = await fetch(`/api/customers?${query}`, { signal });
    if (!response.ok) throw new Error(`Customers: ${response.status}`);
    const { rows, total }: CustomerAnswer = await response.json();
    return {
      rows: rows.map((row) => ({ ...row, joinedOn: new Date(row.joinedOn) })),
      rowCount: total,
    };
  },
};

export default function CustomerTable() {
  return (
    <DataTable
      label="Customers"
      dataSource={CUSTOMERS}
      columns={COLUMNS}
      rowSelection={false}
      disableRowGrouping
      disablePivoting
      showToolbar
    />
  );
}
```

## Edit in the table

- `editable` allows the edit in a column, and `isCellEditable` decides for one cell.
- `preProcessEditCellProps` checks a value while a person types. An `error` stops the save, and the editor shows its text.
- With a `dataSource`, save in its `updateRow` and show the error in `onDataSourceError`.
- `processRowUpdate` saves the row and returns it as the server stored it. If it throws, the cell stays open with its value, so `onProcessRowUpdateError` says what went wrong.

```tsx
import { useSnackbar } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  id: string;
  name: string;
  stock: number;
  isArchived: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "name", headerName: "Product", editable: true },
  {
    field: "stock",
    headerName: "In stock",
    type: "number",
    editable: true,
    preProcessEditCellProps: ({ props }) => ({
      ...props,
      error:
        props.value == null || Number(props.value) < 0
          ? "Enter 0 or more."
          : null,
    }),
  },
  { field: "isArchived", headerName: "Archived", type: "boolean" },
];

export default function ProductTable({
  products,
  saveProduct,
}: {
  products: ReadonlyArray<Product>;
  saveProduct: (product: Product) => Promise<Product>;
}) {
  const { enqueueSnackbar } = useSnackbar();
  return (
    <DataTable
      label="Products"
      rows={products}
      columns={COLUMNS}
      disableRowSelectionOnClick
      isCellEditable={({ row }) => !row.isArchived}
      processRowUpdate={(product) => saveProduct(product)}
      onProcessRowUpdateError={() =>
        enqueueSnackbar({
          message: "The change is not saved. Try again.",
          severity: "error",
        })
      }
    />
  );
}
```

## An admin list on a server

- The `dataSource` stands outside of the component, so it stays the same object. It reads the rows in `getRows` and saves an edit in `updateRow`.
- The component calls `useSnackbar`, and the `dataSource` never needs it. `onDataSourceError` reports a failed save. The table shows a failed load itself, with "Try again".
- After an add or a delete, `clearCache` and `fetchRows` load the rows again, because the server decides their place.
- The dialog stands outside of `toolbarActions`. On a narrow table of cards, the button moves into More, and More closes on a press.
- The editor of `role` always offers "None", so `preProcessEditCellProps` refuses an empty value.
- Ask before the delete, as the first example does. This one leaves that dialog out to stay short.

```tsx
import { useCallback, useMemo, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  useSnackbar,
} from "@romardoinog/harmos-ui";
import {
  ActionsCell,
  ActionsCellItem,
  type DataSource,
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface User {
  id: string;
  name: string;
  role: "admin" | "member";
}

const ROLES = [
  { value: "admin", label: "Admin" },
  { value: "member", label: "Member" },
];

const NOT_SAVED = "The change is not saved. Try again.";

async function send(path: string, init?: RequestInit) {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error(`Users: ${response.status}`);
  return response;
}

function toJson(method: string, value: unknown): RequestInit {
  const headers = { "Content-Type": "application/json" };
  return { method, headers, body: JSON.stringify(value) };
}

const USERS: DataSource<User> = {
  async getRows({ sortModel, filterModel, start, end }, { signal }) {
    const query = new URLSearchParams({
      sort: JSON.stringify(sortModel),
      filter: JSON.stringify(filterModel),
      start: String(start),
      end: String(end),
    });
    const response = await send(`/api/users?${query}`, { signal });
    const answer: { rows: ReadonlyArray<User>; total: number } =
      await response.json();
    return { rows: answer.rows, rowCount: answer.total };
  },
  async updateRow({ rowId, updatedRow }) {
    const path = `/api/users/${rowId}`;
    const response = await send(path, toJson("PATCH", updatedRow));
    const saved: User = await response.json();
    return saved;
  },
};

const DATA_COLUMNS: ReadonlyArray<DataTableColumn<User>> = [
  { field: "name", headerName: "Name", editable: true, flex: 1 },
  {
    field: "role",
    headerName: "Role",
    type: "singleSelect",
    valueOptions: ROLES,
    editable: true,
    preProcessEditCellProps: ({ props }) => ({
      ...props,
      error: props.value == null ? "Pick a role." : null,
    }),
  },
];

export default function UsersPage() {
  const apiRef = useDataTableApiRef<User>();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  const change = useCallback(
    async (request: () => Promise<Response>, message: string) => {
      try {
        await request();
        apiRef.current?.dataSource.clearCache();
        await apiRef.current?.dataSource.fetchRows();
        enqueueSnackbar({ message, severity: "success" });
      } catch {
        enqueueSnackbar({ message: NOT_SAVED, severity: "error" });
      }
    },
    [apiRef, enqueueSnackbar],
  );

  const columns = useMemo<ReadonlyArray<DataTableColumn<User>>>(
    () => [
      ...DATA_COLUMNS,
      {
        field: "actions",
        headerName: "Actions",
        type: "actions",
        width: 100,
        renderCell: (params) => (
          <ActionsCell {...params}>
            <ActionsCellItem
              label={`Delete ${params.row.name}`}
              showInMenu
              onClick={() => {
                const path = `/api/users/${params.id}`;
                void change(() => send(path, { method: "DELETE" }), "Deleted");
              }}
            />
          </ActionsCell>
        ),
      },
    ],
    [change],
  );

  async function addUser(data: FormData) {
    setIsAddOpen(false);
    const user = { name: String(data.get("name")), role: "member" };
    await change(() => send("/api/users", toJson("POST", user)), "Added");
  }

  return (
    <>
      <DataTable
        label="Users"
        apiRef={apiRef}
        dataSource={USERS}
        columns={columns}
        rowSelection={false}
        disableRowGrouping
        disablePivoting
        showToolbar
        toolbarActions={
          <Button onClick={() => setIsAddOpen(true)}>Add user</Button>
        }
        onDataSourceError={({ type }) => {
          if (type !== "updateRow") return;
          enqueueSnackbar({ message: NOT_SAVED, severity: "error" });
        }}
      />
      <Dialog open={isAddOpen} onClose={() => setIsAddOpen(false)}>
        <form action={addUser}>
          <DialogTitle>Add a user</DialogTitle>
          <DialogContent>
            <TextField name="name" label="Name" required />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Add
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
```

## Groups with totals

- The table adds a column for the groups. It does not hide the grouped column, so `START` does.
- `defaultGroupingExpansionDepth={-1}` opens every group at the start.
- `valueFormatter` also runs for a total, where `row` is an empty object. Read only the `value` in it.

```tsx
import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Sale {
  id: string;
  shop: string;
  product: string;
  amount: number;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const COLUMNS: ReadonlyArray<DataTableColumn<Sale>> = [
  { field: "shop", headerName: "Shop" },
  { field: "product", headerName: "Product" },
  {
    field: "amount",
    headerName: "Amount",
    type: "number",
    valueFormatter: (value) =>
      value == null ? "" : PESOS.format(Number(value)),
  },
];

const START: DataTableInitialState = {
  rowGrouping: { model: ["shop"] },
  aggregation: { model: { amount: "sum" } },
  columns: { columnVisibilityModel: { shop: false } },
};

export default function SalesByShop({ sales }: { sales: ReadonlyArray<Sale> }) {
  return (
    <DataTable
      label="Sales by shop"
      rows={sales}
      columns={COLUMNS}
      initialState={START}
      defaultGroupingExpansionDepth={-1}
      rowSelection={false}
    />
  );
}
```

## A cell with its own text

- `renderCell` draws the name with a class of its own. The table marks only a text that it draws itself, so this cell would get no tooltip if the name is cut off.
- `data-cell-text` on the element marks its text. The table then shows the whole name in a tooltip on hover and on keyboard focus of the cell.
- The marked element holds text only, with no element inside. It is a block element that cuts the text itself with `min-w-0 truncate`, because an inline element has no width to cut at.

```tsx
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Customer {
  id: string;
  name: string;
  city: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Customer>> = [
  {
    field: "name",
    headerName: "Customer",
    width: 160,
    renderCell: ({ formattedValue }) => (
      <div data-cell-text="" className="min-w-0 truncate font-medium">
        {formattedValue}
      </div>
    ),
  },
  { field: "city", headerName: "City" },
];

export default function Customers({
  customers,
}: {
  customers: ReadonlyArray<Customer>;
}) {
  return (
    <DataTable
      label="Customers"
      rows={customers}
      columns={COLUMNS}
      rowSelection={false}
    />
  );
}
```
