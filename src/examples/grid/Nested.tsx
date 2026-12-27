import { Grid, Paper } from "@romardoinog/harmos-ui";

export default function Nested() {
  return (
    <Grid container spacing={4} className="w-full">
      <Grid size={{ xs: 12, sm: 4 }}>
        <Paper className="h-full p-4">Menu</Paper>
      </Grid>
      <Grid container spacing={2} size={{ xs: 12, sm: 8 }}>
        <Grid size={12}>
          <Paper className="p-4">Title</Paper>
        </Grid>
        <Grid size={6}>
          <Paper className="p-4">Text</Paper>
        </Grid>
        <Grid size={6}>
          <Paper className="p-4">Picture</Paper>
        </Grid>
      </Grid>
    </Grid>
  );
}
