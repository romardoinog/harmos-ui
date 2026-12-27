import { useState } from "react";
import { Pagination } from "@romardoinog/harmos-ui";

export default function Sizes() {
  const [page, setPage] = useState(2);
  return (
    <>
      <Pagination
        aria-label="Small"
        page={page}
        count={3}
        onChange={setPage}
        size="small"
      />
      <Pagination
        aria-label="Medium"
        page={page}
        count={3}
        onChange={setPage}
        color="secondary"
      />
      <Pagination
        aria-label="Large"
        page={page}
        count={3}
        onChange={setPage}
        size="large"
        color="success"
      />
    </>
  );
}
