import { Suspense, use } from "react";
import { Skeleton } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type RowParams,
} from "@romardoinog/harmos-ui-data-table";

interface Parcel {
  id: string;
  receiver: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Parcel>> = [
  { field: "id", headerName: "Parcel" },
  { field: "receiver", headerName: "Receiver" },
];

const PARCELS: ReadonlyArray<Parcel> = [
  { id: "P-301", receiver: "Ana Cruz" },
  { id: "P-302", receiver: "Ben Reyes" },
  { id: "P-303", receiver: "Carla Santos" },
];

/** Stands for the request to your server. */
async function loadSteps(id: string): Promise<ReadonlyArray<string>> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return [`${id} left the shop`, "Sorted in Manila", "On the way to you"];
}

const requests = new Map<string, Promise<ReadonlyArray<string>>>();

/** Asks once per parcel, so a panel that opens again shows its steps at once. */
function getSteps(id: string) {
  const known = requests.get(id) ?? null;
  if (known != null) return known;
  const request = loadSteps(id);
  requests.set(id, request);
  return request;
}

function Steps({ id }: { id: string }) {
  const steps = use(getSteps(id));
  return (
    <ol className="list-decimal ps-5 text-sm">
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
}

function renderSteps({ row }: RowParams<Parcel>) {
  return (
    <div className="p-5">
      <Suspense fallback={<Skeleton variant="rounded" height={60} />}>
        <Steps id={row.id} />
      </Suspense>
    </div>
  );
}

export default function LoadOnOpen() {
  return (
    <DataTable
      label="Parcels"
      rows={PARCELS}
      columns={COLUMNS}
      getDetailPanelContent={renderSteps}
      getDetailPanelHeight={() => "auto"}
      hideFooter
    />
  );
}
