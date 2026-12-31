import { useState } from "react";
import { FormControlLabel, Select, Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type LoadingVariant,
} from "@romardoinog/harmos-ui-data-table";

interface Invoice {
  id: string;
  customer: string;
  due: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Invoice>> = [
  { field: "id", headerName: "Invoice" },
  { field: "customer", headerName: "Customer" },
  { field: "due", headerName: "Due" },
];

const INVOICES: ReadonlyArray<Invoice> = [
  { id: "INV-201", customer: "Reyes Bakery", due: "3 March" },
  { id: "INV-202", customer: "Santos Clinic", due: "8 March" },
  { id: "INV-203", customer: "Cruz Garage", due: "15 March" },
  { id: "INV-204", customer: "Lim Hardware", due: "21 March" },
];

const NO_INVOICES: ReadonlyArray<Invoice> = [];

const VARIANTS: ReadonlyArray<{ value: LoadingVariant; label: string }> = [
  { value: "linear-progress", label: "Line" },
  { value: "circular-progress", label: "Circle" },
  { value: "skeleton", label: "Grey rows" },
];

export default function Loading() {
  const [variant, setVariant] = useState<LoadingVariant>("linear-progress");
  const [hasRows, setHasRows] = useState(true);
  return (
    <>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <Select
          label="Variant"
          className="w-44"
          options={VARIANTS}
          value={variant}
          onChange={(_, value) => {
            if (value != null) setVariant(value);
          }}
        />
        <FormControlLabel
          label="With old rows"
          control={
            <Switch
              checked={hasRows}
              onChange={(_, checked) => setHasRows(checked)}
            />
          }
        />
      </div>
      <DataTable
        label="Invoices"
        rows={hasRows ? INVOICES : NO_INVOICES}
        columns={COLUMNS}
        loading
        loadingVariant={variant}
        loadingVariantWithoutRows={variant}
        loadingRowCount={4}
        hideFooter
      />
    </>
  );
}
