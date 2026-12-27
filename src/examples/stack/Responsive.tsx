import { Paper, Stack } from "@romardoinog/harmos-ui";

export default function Responsive() {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={{ xs: 2, sm: 6 }}
      className="w-full"
    >
      <Paper className="flex-1 p-4">First</Paper>
      <Paper className="flex-1 p-4">Second</Paper>
      <Paper className="flex-1 p-4">Third</Paper>
    </Stack>
  );
}
