import { useState } from "react";
import { TablePagination } from "@romardoinog/harmos-ui";

export default function OwnTexts() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  return (
    <TablePagination
      count={42}
      page={page}
      rowsPerPage={rowsPerPage}
      labelRowsPerPage="Books per page"
      labelDisplayedRows={({ from, to, count }) =>
        `Books ${from} to ${to} of ${count}`
      }
      previousLabel="Previous books"
      nextLabel="Next books"
      onPageChange={setPage}
      onRowsPerPageChange={(size) => {
        setRowsPerPage(size);
        setPage(0);
      }}
    />
  );
}
