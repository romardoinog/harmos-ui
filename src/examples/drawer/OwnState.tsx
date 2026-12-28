import { useState } from "react";
import { Button, Drawer, TextField, Typography } from "@romardoinog/harmos-ui";

export default function OwnState() {
  const [isOpen, setIsOpen] = useState(false);
  const [task, setTask] = useState("Water the plants");
  return (
    <>
      <Typography>Task: {task}</Typography>
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Change the task
      </Button>
      <Drawer
        anchor="right"
        aria-label="Change the task"
        open={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <form
          className="flex flex-col items-start gap-4 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            setTask(String(data.get("task")));
            setIsOpen(false);
          }}
        >
          <TextField label="Task" name="task" required defaultValue={task} />
          <Button type="submit" variant="contained">
            Done
          </Button>
        </form>
      </Drawer>
    </>
  );
}
