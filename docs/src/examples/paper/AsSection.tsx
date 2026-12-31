import { Paper, Typography } from "@romardoinog/harmos-ui";

export default function AsSection() {
  return (
    <Paper
      render={<section aria-labelledby="opening-hours" />}
      className="w-full max-w-sm p-5"
    >
      <Typography variant="h6" render={<h4 id="opening-hours" />} gutterBottom>
        Opening hours
      </Typography>
      <Typography variant="body2" color="muted">
        Monday to Friday, from 9:00 to 17:00.
      </Typography>
    </Paper>
  );
}
