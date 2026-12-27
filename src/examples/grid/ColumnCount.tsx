import { Grid } from "@romardoinog/harmos-ui";

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

export default function ColumnCount() {
  return (
    <Grid container columns={7} spacing={1} className="w-full">
      {DAYS.map((day) => (
        <Grid
          key={day}
          size={1}
          className="rounded-2xl bg-panel py-3 text-center text-sm"
        >
          {day}
        </Grid>
      ))}
    </Grid>
  );
}
