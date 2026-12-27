import { Button, Stack, Typography } from "@romardoinog/harmos-ui";

export default function Alignment() {
  return (
    <Stack
      direction="row"
      spacing={4}
      alignItems="center"
      justifyContent="space-between"
      className="w-full max-w-md rounded-2xl bg-panel p-4"
    >
      <Stack>
        <Typography variant="subtitle1">Weekly report</Typography>
        <Typography variant="body2" color="muted">
          Every Monday at 9:00
        </Typography>
      </Stack>
      <Button variant="outlined">Edit</Button>
    </Stack>
  );
}
