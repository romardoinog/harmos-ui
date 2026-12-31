import { Grid, Paper } from "@romardoinog/harmos-ui";

export default function Spacing() {
  return (
    <>
      <Grid container spacing={1} className="w-full">
        <Grid size={6}>
          <Paper className="p-4">4px</Paper>
        </Grid>
        <Grid size={6}>
          <Paper className="p-4">4px</Paper>
        </Grid>
      </Grid>
      <Grid container spacing={4} className="w-full">
        <Grid size={6}>
          <Paper className="p-4">16px</Paper>
        </Grid>
        <Grid size={6}>
          <Paper className="p-4">16px</Paper>
        </Grid>
      </Grid>
    </>
  );
}
