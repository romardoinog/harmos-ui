import { useState } from "react";
import {
  List,
  ListItem,
  ListItemText,
  Paper,
  Select,
} from "@romardoinog/harmos-ui";

const OWNERS = [
  { value: null, label: "All owners" },
  { value: "Ana", label: "Ana" },
  { value: "Ben", label: "Ben" },
];

const TASKS = [
  { title: "Order the chairs", owner: "Ana" },
  { title: "Paint the wall", owner: "Ben" },
  { title: "Fix the lamp", owner: "Ana" },
] as const;

export default function TaskFilter() {
  const [owner, setOwner] = useState<string | null>(null);
  const tasks = TASKS.filter((task) => owner == null || task.owner === owner);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Select
        size="small"
        fullWidth={false}
        aria-label="Filter by owner"
        options={OWNERS}
        value={owner}
        onChange={(_, value) => setOwner(value)}
      />
      <Paper>
        <List>
          {tasks.map((task) => (
            <ListItem key={task.title}>
              <ListItemText primary={task.title} secondary={task.owner} />
            </ListItem>
          ))}
        </List>
      </Paper>
    </div>
  );
}
