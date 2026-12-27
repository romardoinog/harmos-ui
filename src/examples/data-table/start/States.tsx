import { useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Message {
  id: string;
  subject: string;
  sender: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Message>> = [
  { field: "subject", headerName: "Subject" },
  { field: "sender", headerName: "From" },
];

const NO_MESSAGES: ReadonlyArray<Message> = [];

const TEXTS = { noRows: "You have read every message." };

export default function States() {
  const [isLoading, setIsLoading] = useState(false);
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
      <DataTable
        label="Messages"
        rows={NO_MESSAGES}
        columns={COLUMNS}
        loading={isLoading}
        localeText={TEXTS}
        hideFooter
      />
    </>
  );
}
