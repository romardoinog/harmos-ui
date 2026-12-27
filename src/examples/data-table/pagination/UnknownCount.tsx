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
const EMPTY_PAGE: VisitPage = { rows: [], meta: {} };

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
  const [shownModel, setShownModel] = useState<PaginationModel | null>(null);
  const [{ rows, meta }, setVisitPage] = useState(EMPTY_PAGE);

  useEffect(() => {
    let isCurrent = true;
    async function load() {
      const visitPage = await queryVisits(model);
      // A person already opened another page.
      if (!isCurrent) return;
      setVisitPage(visitPage);
      setShownModel(model);
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [model]);

  return (
    <DataTable
      label="Visits"
      rows={rows}
      columns={COLUMNS}
      paginationMode="server"
      rowCount={-1}
      estimatedRowCount={20}
      paginationMeta={meta}
      paginationModel={model}
      onPaginationModelChange={setModel}
      pageSizeOptions={[5]}
      loading={shownModel !== model}
      disableColumnSorting
      disableColumnFilter
    />
  );
}
