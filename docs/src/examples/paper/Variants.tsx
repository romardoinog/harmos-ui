import { Paper } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <>
      <Paper className="p-5">Outlined</Paper>
      <Paper variant="elevation" className="p-5">
        Elevation
      </Paper>
      <Paper square className="p-5">
        Square
      </Paper>
    </>
  );
}
