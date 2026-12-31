import { useState } from "react";
import {
  AlertDialog,
  Button,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Typography,
} from "@romardoinog/harmos-ui";

export default function WithTrigger() {
  const [notes, setNotes] = useState(3);
  return (
    <>
      <AlertDialog
        trigger={
          <Button variant="outlined" color="error" disabled={notes === 0}>
            Delete all notes
          </Button>
        }
      >
        <DialogTitle>Delete all notes?</DialogTitle>
        <DialogContent>
          <DialogContentText>You cannot get them back.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <DialogClose render={<Button color="secondary" />}>Keep</DialogClose>
          <DialogClose
            render={<Button variant="contained" color="error" />}
            onClick={() => setNotes(0)}
          >
            Delete
          </DialogClose>
        </DialogActions>
      </AlertDialog>
      <Typography color="muted">Notes: {notes}</Typography>
    </>
  );
}
