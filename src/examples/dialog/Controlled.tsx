import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@romardoinog/harmos-ui";

export default function Controlled() {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteReport = () => {
    setIsDeleting(true);
    setTimeout(() => {
      setIsDeleting(false);
      setIsOpen(false);
    }, 1500);
  };
  return (
    <>
      <Button variant="outlined" color="error" onClick={() => setIsOpen(true)}>
        Delete the report
      </Button>
      <Dialog
        open={isOpen}
        // Escape and a press outside close nothing while the delete runs.
        onClose={() => {
          if (!isDeleting) setIsOpen(false);
        }}
        maxWidth="xs"
      >
        <DialogTitle>Delete the report?</DialogTitle>
        <DialogContent>
          <DialogContentText>You cannot get it back.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <DialogClose
            disabled={isDeleting}
            render={<Button color="secondary" />}
          >
            Keep
          </DialogClose>
          <Button
            variant="contained"
            color="error"
            loading={isDeleting}
            // `loading` turns the button off. This keeps the keyboard focus in the dialog.
            focusableWhenDisabled
            onClick={deleteReport}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
