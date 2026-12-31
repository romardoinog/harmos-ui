import { Paper } from "@romardoinog/harmos-ui";

const ELEVATIONS = [0, 1, 2, 3, 4, 5] as const;

export default function Elevations() {
  return ELEVATIONS.map((elevation) => (
    <Paper
      key={elevation}
      variant="elevation"
      elevation={elevation}
      className="grid size-20 place-items-center"
    >
      {elevation}
    </Paper>
  ));
}
