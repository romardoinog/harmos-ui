import { useId, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from "@romardoinog/harmos-ui";

export default function WithForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [task, setTask] = useState("Water the plants");
  const formId = useId();
  const save = (data: FormData) => {
    setTask(String(data.get("task")));
    setIsOpen(false);
  };
  return (
    <>
      <Typography>Task: {task}</Typography>
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Rename
      </Button>
      <Dialog open={isOpen} onClose={() => setIsOpen(false)} maxWidth="xs">
        <DialogTitle>Rename the task</DialogTitle>
        <DialogContent render={<form id={formId} action={save} />}>
          <TextField name="task" label="Name" defaultValue={task} required />
        </DialogContent>
        <DialogActions>
          <DialogClose render={<Button color="secondary" />}>
            Cancel
          </DialogClose>
          <Button type="submit" form={formId} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
