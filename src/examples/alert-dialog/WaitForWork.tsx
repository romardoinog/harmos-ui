import { useState } from "react";
import {
  AlertDialog,
  Button,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@romardoinog/harmos-ui";

export default function WaitForWork() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const sendOrder = () => {
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      setIsOpen(false);
    }, 1500);
  };
  return (
    <>
      <Button variant="contained" onClick={() => setIsOpen(true)}>
        Send the order
      </Button>
      <AlertDialog
        open={isOpen}
        // Escape closes nothing while the order is on its way.
        onClose={() => setIsOpen(isSending)}
      >
        <DialogTitle>Send the order?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You cannot change the order after you send it.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <DialogClose
            disabled={isSending}
            render={<Button color="secondary" />}
          >
            Wait
          </DialogClose>
          <Button
            variant="contained"
            loading={isSending}
            // `loading` turns the button off. This keeps the keyboard focus in the dialog.
            focusableWhenDisabled
            onClick={sendOrder}
          >
            Send
          </Button>
        </DialogActions>
      </AlertDialog>
    </>
  );
}
