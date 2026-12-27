import { Grid, Paper } from "@romardoinog/harmos-ui";

export default function Basic() {
  return (
    <Grid container spacing={4} className="w-full">
      <Grid size={8}>
        <Paper className="p-4">8</Paper>
      </Grid>
      <Grid size={4}>
        <Paper className="p-4">4</Paper>
      </Grid>
      <Grid size={4}>
        <Paper className="p-4">4</Paper>
      </Grid>
      <Grid size={8}>
        <Paper className="p-4">8</Paper>
      </Grid>
    </Grid>
  );
}
