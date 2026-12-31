import { useState } from "react";
import { Pagination, Typography } from "@romardoinog/harmos-ui";

export default function Pages() {
  const [page, setPage] = useState(1);
  return (
    <>
      <Pagination page={page} count={10} onChange={setPage} />
      <Typography color="muted">Page {page} of 10</Typography>
    </>
  );
}
