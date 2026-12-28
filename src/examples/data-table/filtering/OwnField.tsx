import { Rating } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  type FilterInputProps,
  type FilterOperator,
} from "@romardoinog/harmos-ui-data-table";

interface Restaurant {
  id: string;
  name: string;
  city: string;
  stars: number;
}

function StarsField({ item, applyValue, disabled }: FilterInputProps) {
  return (
    <Rating
      aria-label="Lowest number of stars"
      disabled={disabled}
      value={typeof item.value === "number" ? item.value : null}
      onChange={(_, value) => applyValue({ ...item, value })}
    />
  );
}

const STARS_OPERATORS: ReadonlyArray<FilterOperator<Restaurant>> = [
  {
    value: "atLeast",
    label: "is at least",
    InputComponent: StarsField,
    getValueAsString: (value) => `${value} stars`,
    getApplyFilterFn({ value: lowest }) {
      if (typeof lowest !== "number") return null;
      return (stars) => Number(stars) >= lowest;
    },
  },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Restaurant>> = [
  { field: "name", headerName: "Restaurant" },
  { field: "city", headerName: "City" },
  {
    field: "stars",
    headerName: "Stars",
    type: "number",
    align: "start",
    headerAlign: "start",
    filterOperators: STARS_OPERATORS,
    renderCell: ({ row, rowNode, formattedValue }) => {
      // A group or a total has no row of its own, so `row` is empty there.
      if (rowNode.type !== "leaf") return formattedValue;
      return <Rating readOnly size="small" value={row.stars} />;
    },
  },
];

const RESTAURANTS: ReadonlyArray<Restaurant> = [
  { id: "1", name: "Casa Verde", city: "Manila", stars: 4 },
  { id: "2", name: "Noodle Corner", city: "Cebu", stars: 3 },
  { id: "3", name: "The Grill", city: "Davao", stars: 5 },
  { id: "4", name: "Sea Breeze", city: "Cebu", stars: 2 },
  { id: "5", name: "Lola's Kitchen", city: "Iloilo", stars: 5 },
];

const GOOD_ONES: DataTableInitialState = {
  filter: {
    filterModel: {
      items: [{ id: 1, field: "stars", operator: "atLeast", value: 4 }],
    },
  },
};

export default function OwnField() {
  return (
    <DataTable
      label="Restaurants"
      rows={RESTAURANTS}
      columns={COLUMNS}
      initialState={GOOD_ONES}
      showToolbar
      hideFooter
    />
  );
}
