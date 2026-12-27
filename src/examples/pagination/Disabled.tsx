import { useState } from "react";
import { FormControlLabel, Pagination, Switch } from "@romardoinog/harmos-ui";

export default function Disabled() {
  const [page, setPage] = useState(2);
  const [isLoading, setIsLoading] = useState(true);
  return (
    <>
      <FormControlLabel
        label="Loading"
        control={
          <Switch
            checked={isLoading}
            onChange={(_, checked) => setIsLoading(checked)}
          />
        }
      />
      <Pagination
        page={page}
        count={5}
        onChange={setPage}
        disabled={isLoading}
      />
    </>
  );
}
