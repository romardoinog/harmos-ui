import { Button, Empty } from "@romardoinog/harmos-ui";

import { ListTodo } from "lucide-react";

export default function WithActions() {
  return (
    <Empty
      icon={<ListTodo />}
      title="No tasks yet"
      description="Write your first task, or copy the tasks of last week."
    >
      <Button variant="contained">Add a task</Button>
      <Button variant="outlined">Copy last week</Button>
    </Empty>
  );
}
