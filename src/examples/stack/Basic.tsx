import { Paper, Stack } from "@romardoinog/harmos-ui";

export default function Basic() {
  return (
    <Stack spacing={4} className="w-full max-w-sm">
      <Paper className="p-4">First</Paper>
      <Paper className="p-4">Second</Paper>
      <Paper className="p-4">Third</Paper>
    </Stack>
  );
}
