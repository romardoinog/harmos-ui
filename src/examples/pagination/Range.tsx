import { useState } from "react";
import { Pagination } from "@romardoinog/harmos-ui";

export default function Range() {
  const [page, setPage] = useState(10);
  return (
    <>
      <Pagination
        aria-label="Only the current page"
        page={page}
        count={20}
        onChange={setPage}
        siblingCount={0}
      />
      <Pagination
        aria-label="Two pages at each end"
        page={page}
        count={20}
        onChange={setPage}
        boundaryCount={2}
      />
    </>
  );
}
