import { useState } from "react";
import { Button, TextField } from "@romardoinog/harmos-ui";
import {
  type ComputedColumn,
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Parcel {
  id: string;
  city: string;
  kilos: number;
  boxes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Parcel>> = [
  { field: "city", headerName: "City" },
  { field: "kilos", headerName: "Kilos", type: "number" },
  { field: "boxes", headerName: "Boxes", type: "number" },
];

const PARCELS: ReadonlyArray<Parcel> = [
  { id: "1", city: "Baguio", kilos: 24, boxes: 3 },
  { id: "2", city: "Cebu City", kilos: 60, boxes: 5 },
  { id: "3", city: "Davao City", kilos: 18, boxes: 2 },
];

export default function FromCode() {
  const apiRef = useDataTableApiRef<Parcel>();
  const [formula, setFormula] = useState("=kilos / boxes");
  const [problem, setProblem] = useState<string | null>(null);

  async function showResult() {
    const api = apiRef.current;
    if (api == null) return;
    const definition: ComputedColumn = {
      field: "result",
      headerName: "Result",
      formula,
      type: "number",
    };
    // The check returns a promise, because the table loads the formula code at the first use.
    const { isValid, issues } = await api.validateComputedColumn(definition);
    setProblem(issues[0]?.message ?? null);
    if (!isValid) return;
    api.removeComputedColumn("result");
    api.addComputedColumn(definition);
  }

  return (
    <>
      <TextField
        label="Formula"
        value={formula}
        error={problem != null}
        helperText={problem ?? "Use the fields kilos and boxes."}
        onChange={(event) => setFormula(event.currentTarget.value)}
      />
      <Button variant="contained" onClick={showResult}>
        Show the result
      </Button>
      <DataTable
        label="Parcels"
        apiRef={apiRef}
        rows={PARCELS}
        columns={COLUMNS}
        hideFooter
      />
    </>
  );
}
