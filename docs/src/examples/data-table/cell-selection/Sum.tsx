import { useState } from "react";
import {
  type CellSelectionModel,
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Harvest {
  id: string;
  farm: string;
  rice: number;
  corn: number;
  beans: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Harvest>> = [
  { field: "farm", headerName: "Farm" },
  { field: "rice", headerName: "Rice", type: "number" },
  { field: "corn", headerName: "Corn", type: "number" },
  { field: "beans", headerName: "Beans", type: "number" },
];

const HARVESTS: ReadonlyArray<Harvest> = [
  { id: "1", farm: "Hill", rice: 40, corn: 22, beans: 9 },
  { id: "2", farm: "River", rice: 65, corn: 18, beans: 14 },
  { id: "3", farm: "Lake", rice: 51, corn: 30, beans: 7 },
];

export default function Sum() {
  const apiRef = useDataTableApiRef<Harvest>();
  const [sum, setSum] = useState(0);

  function addUp(model: CellSelectionModel) {
    let nextSum = 0;
    for (const [id, fields] of model) {
      for (const field of fields) {
        const value = apiRef.current?.getCellValue(id, field) ?? null;
        if (typeof value === "number") nextSum += value;
      }
    }
    setSum(nextSum);
  }

  return (
    <>
      <DataTable
        label="Harvest in tons"
        apiRef={apiRef}
        rows={HARVESTS}
        columns={COLUMNS}
        cellSelection
        onCellSelectionModelChange={addUp}
        hideFooter
      />
      <p role="status" className="text-sm">
        Sum of the selected cells: {sum}
      </p>
    </>
  );
}
