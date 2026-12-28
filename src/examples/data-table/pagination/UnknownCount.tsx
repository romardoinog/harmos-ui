import { useEffect, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type PaginationMeta,
  type PaginationModel,
} from "@romardoinog/harmos-ui-data-table";

interface Visit {
  id: string;
  page: string;
  seconds: number;
}

interface VisitPage {
  rows: ReadonlyArray<Visit>;
  meta: PaginationMeta;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Visit>> = [
  { field: "page", headerName: "Page" },
  { field: "seconds", headerName: "Seconds", type: "number" },
];

const VISITS: ReadonlyArray<Visit> = Array.from({ length: 18 }, (_, index) => ({
  id: String(index + 1),
  page: `/articles/${index + 1}`,
  seconds: 5 + ((index * 17) % 90),
}));

const FIRST_PAGE: PaginationModel = { page: 0, pageSize: 5 };
const NO_VISITS: ReadonlyArray<Visit> = [];
const NO_META: PaginationMeta = {};

/** Stands for a server that knows only if another page follows. */
async function queryVisits({
  page,
  pageSize,
}: PaginationModel): Promise<VisitPage> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const end = (page + 1) * pageSize;
  return {
    rows: VISITS.slice(page * pageSize, end),
    meta: { hasNextPage: end < VISITS.length },
  };
}

export default function UnknownCount() {
  const [model, setModel] = useState(FIRST_PAGE);
  // One answer holds the rows, the meta and its page, so the table never gets parts of two answers.
  const [answer, setAnswer] = useState<
    (VisitPage & { model: PaginationModel }) | null
  >(null);

  useEffect(() => {
    let isCurrent = true;
    async function load() {
      const visitPage = await queryVisits(model);
      // A person already opened another page.
      if (isCurrent) setAnswer({ ...visitPage, model });
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [model]);

  return (
    <DataTable
      label="Visits"
      rows={answer?.rows ?? NO_VISITS}
      columns={COLUMNS}
      paginationMode="server"
      rowCount={-1}
      estimatedRowCount={20}
      paginationMeta={answer?.meta ?? NO_META}
      paginationModel={model}
      onPaginationModelChange={setModel}
      pageSizeOptions={[5]}
      loading={answer?.model !== model}
      disableColumnSorting
      disableColumnFilter
    />
  );
}
