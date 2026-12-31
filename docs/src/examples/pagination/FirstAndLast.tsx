import { useState } from "react";
import { Pagination } from "@romardoinog/harmos-ui";

export default function FirstAndLast() {
  const [page, setPage] = useState(4);
  return (
    <Pagination
      page={page}
      count={12}
      onChange={setPage}
      showFirstButton
      showLastButton
    />
  );
}
