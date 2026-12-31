import { Grid, Paper } from "@romardoinog/harmos-ui";

export default function Offset() {
  return (
    <Grid container spacing={4} className="w-full">
      <Grid size={4}>
        <Paper className="p-4">4</Paper>
      </Grid>
      <Grid size={4} offset={8}>
        <Paper className="p-4">4 after 8</Paper>
      </Grid>
      <Grid size={6} offset={3}>
        <Paper className="p-4">6 after 3</Paper>
      </Grid>
    </Grid>
  );
}
