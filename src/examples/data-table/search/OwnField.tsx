import { useMemo, useState } from "react";
import { FormControlLabel, Switch, TextField } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type FilterModel,
} from "@romardoinog/harmos-ui-data-table";

interface Plant {
  id: string;
  name: string;
  light: string;
  water: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Plant>> = [
  { field: "name", headerName: "Plant" },
  { field: "light", headerName: "Light" },
  { field: "water", headerName: "Water" },
];

const PLANTS: ReadonlyArray<Plant> = [
  { id: "1", name: "Aloe", light: "Full sun", water: "Monthly" },
  { id: "2", name: "Fern", light: "Shade", water: "Daily" },
  { id: "3", name: "Monstera", light: "Half shade", water: "Weekly" },
  { id: "4", name: "Orchid", light: "Half shade", water: "Weekly" },
  { id: "5", name: "Rosemary", light: "Full sun", water: "Weekly" },
];

export default function OwnField() {
  const [text, setText] = useState("sun weekly");
  const [isAnyWord, setIsAnyWord] = useState(true);
  const filterModel = useMemo(
    (): FilterModel => ({
      items: [],
      quickFilterValues: text.split(" "),
      quickFilterLogicOperator: isAnyWord ? "or" : "and",
    }),
    [text, isAnyWord],
  );
  return (
    <>
      <TextField
        type="search"
        label="Search the plants"
        className="max-w-xs"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <FormControlLabel
        label="One word is enough"
        control={
          <Switch
            checked={isAnyWord}
            onChange={(_, checked) => setIsAnyWord(checked)}
          />
        }
      />
      <DataTable
        label="Plants"
        rows={PLANTS}
        columns={COLUMNS}
        filterModel={filterModel}
        disableColumnFilter
        hideFooter
      />
    </>
  );
}
