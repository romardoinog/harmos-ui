import { useEffect, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type PaginationModel,
} from "@romardoinog/harmos-ui-data-table";

interface Payment {
  id: string;
  customer: string;
  amount: number;
}

interface PaymentPage {
  rows: ReadonlyArray<Payment>;
  total: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Payment>> = [
  { field: "customer", headerName: "Customer" },
  { field: "amount", headerName: "Amount", type: "number" },
];

const PAYMENTS: ReadonlyArray<Payment> = Array.from(
  { length: 42 },
  (_, index) => ({
    id: String(index + 1),
    customer: `Customer ${index + 1}`,
    amount: 150 + ((index * 370) % 2900),
  }),
);

const PAGE_SIZES = [5, 10];
const NO_PAYMENTS: ReadonlyArray<Payment> = [];

/** Stands for the request to your server, which returns one page and the number of all rows. */
async function queryPayments({
  page,
  pageSize,
}: PaginationModel): Promise<PaymentPage> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const start = page * pageSize;
  return {
    rows: PAYMENTS.slice(start, start + pageSize),
    total: PAYMENTS.length,
  };
}

export default function ServerPages() {
  const [model, setModel] = useState<PaginationModel>({ page: 0, pageSize: 5 });
  const [answer, setAnswer] = useState<
    (PaymentPage & { model: PaginationModel }) | null
  >(null);

  useEffect(() => {
    let isCurrent = true;
    async function load() {
      const page = await queryPayments(model);
      // A person already opened another page.
      if (isCurrent) setAnswer({ ...page, model });
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [model]);

  return (
    <DataTable
      label="Payments"
      rows={answer?.rows ?? NO_PAYMENTS}
      columns={COLUMNS}
      paginationMode="server"
      rowCount={answer?.total ?? 0}
      paginationModel={model}
      onPaginationModelChange={setModel}
      pageSizeOptions={PAGE_SIZES}
      loading={answer?.model !== model}
      disableColumnSorting
      disableColumnFilter
    />
  );
}
