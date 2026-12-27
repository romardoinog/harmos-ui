import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

import { Settings2 } from "lucide-react";

interface Ticket {
  id: string;
  subject: string;
  customer: string;
  priority: string;
  agent: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Ticket>> = [
  { field: "subject", headerName: "Subject" },
  { field: "customer", headerName: "Customer" },
  { field: "priority", headerName: "Priority" },
  { field: "agent", headerName: "Agent" },
];

const TICKETS: ReadonlyArray<Ticket> = [
  {
    id: "1",
    subject: "Cannot sign in",
    customer: "Ana Cruz",
    priority: "High",
    agent: "Dino",
  },
  {
    id: "2",
    subject: "Wrong address",
    customer: "Ben Reyes",
    priority: "Low",
    agent: "Ella",
  },
  {
    id: "3",
    subject: "Refund request",
    customer: "Carla Santos",
    priority: "Normal",
    agent: "Dino",
  },
];

export default function OpenPanel() {
  const apiRef = useDataTableApiRef<Ticket>();
  return (
    <>
      <Button
        variant="outlined"
        startIcon={<Settings2 />}
        onClick={() => apiRef.current?.showPanel("columns")}
      >
        Choose columns
      </Button>
      <DataTable
        label="Tickets"
        apiRef={apiRef}
        rows={TICKETS}
        columns={COLUMNS}
        hideFooter
      />
    </>
  );
}
