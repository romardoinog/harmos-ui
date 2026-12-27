import {
  Button,
  Dialog,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@romardoinog/harmos-ui";

export default function WithTrigger() {
  return (
    <Dialog
      maxWidth="xs"
      trigger={<Button variant="outlined">Leave the group</Button>}
    >
      <DialogTitle>Leave the group?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          You no longer get messages from the reading group.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <DialogClose render={<Button color="secondary" />}>Stay</DialogClose>
        <DialogClose render={<Button variant="contained" />}>Leave</DialogClose>
      </DialogActions>
    </Dialog>
  );
}
