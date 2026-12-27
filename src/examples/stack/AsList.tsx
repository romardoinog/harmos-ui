import { Paper, Stack } from "@romardoinog/harmos-ui";

const TASKS = ["Write the text", "Check the pictures", "Send it"] as const;

export default function AsList() {
  return (
    <Stack render={<ul />} spacing={2} className="w-full max-w-sm">
      {TASKS.map((task) => (
        <Paper key={task} render={<li />} className="p-4">
          {task}
        </Paper>
      ))}
    </Stack>
  );
}
