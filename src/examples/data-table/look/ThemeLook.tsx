import { useState } from "react";
import {
  createTheme,
  FormControlLabel,
  Switch,
  ThemeProvider,
} from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Plant {
  id: string;
  name: string;
  water: string;
  light: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Plant>> = [
  { field: "name", headerName: "Plant" },
  { field: "water", headerName: "Water" },
  { field: "light", headerName: "Light" },
];

const PLANTS: ReadonlyArray<Plant> = [
  { id: "1", name: "Fern", water: "Every 2 days", light: "Shade" },
  { id: "2", name: "Cactus", water: "Every 3 weeks", light: "Full sun" },
  { id: "3", name: "Basil", water: "Every day", light: "Full sun" },
  { id: "4", name: "Orchid", water: "Every week", light: "Half shade" },
];

const THEME = createTheme({
  components: {
    DataTable: {
      defaultProps: { hideFooter: true },
      classes: {
        frame:
          "rounded-xl [--frame-corner:calc(var(--radius-xl)-var(--default-border-width)*var(--corner-scale,1))]",
        headCell: "uppercase",
      },
      variants: [
        { props: { density: "compact" }, classes: { cell: "text-xs" } },
        { props: { layout: "cards" }, classes: { cellLabel: "uppercase" } },
      ],
    },
  },
});

export default function ThemeLook() {
  const [isCompact, setIsCompact] = useState(true);
  return (
    <ThemeProvider theme={THEME}>
      <FormControlLabel
        label="Compact"
        control={
          <Switch
            checked={isCompact}
            onChange={(_event, checked) => setIsCompact(checked)}
          />
        }
      />
      <DataTable
        label="Plants"
        rows={PLANTS}
        columns={COLUMNS}
        density={isCompact ? "compact" : "standard"}
      />
    </ThemeProvider>
  );
}
