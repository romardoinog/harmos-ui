import { useState } from "react";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Comment {
  id: string;
  author: string;
  text: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Comment>> = [
  { field: "author", headerName: "Author" },
  { field: "text", headerName: "Comment" },
];

const AUTHORS = ["Mia Castro", "Noel Pascual", "Olga Perez"] as const;

const COMMENTS: ReadonlyArray<Comment> = Array.from(
  { length: 70 },
  (_, index) => ({
    id: String(index + 1),
    author: AUTHORS[index % AUTHORS.length] ?? "Mia Castro",
    text: `Comment number ${index + 1}`,
  }),
);

const ROWS_PER_REQUEST = 20;

/** Stands for the request to your server. */
async function queryComments(start: number) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return COMMENTS.slice(start, start + ROWS_PER_REQUEST);
}

export default function OwnRequests() {
  const [comments, setComments] = useState(COMMENTS.slice(0, ROWS_PER_REQUEST));
  const [isLoading, setIsLoading] = useState(false);

  async function loadMore() {
    if (isLoading || comments.length === COMMENTS.length) return;
    setIsLoading(true);
    const nextComments = await queryComments(comments.length);
    setComments([...comments, ...nextComments]);
    setIsLoading(false);
  }

  return (
    <DataTable
      label="Comments"
      rows={comments}
      columns={COLUMNS}
      height={400}
      loading={isLoading}
      onRowsScrollEnd={loadMore}
      scrollEndThreshold={200}
      pagination={false}
      disableColumnSorting
      disableColumnFilter
      hideFooter
    />
  );
}
