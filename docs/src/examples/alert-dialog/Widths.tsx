import {
  AlertDialog,
  Button,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@romardoinog/harmos-ui";

const WIDTHS = ["xs", "sm", "md"] as const;

export default function Widths() {
  return WIDTHS.map((width) => (
    <AlertDialog
      key={width}
      maxWidth={width}
      trigger={<Button variant="outlined">{width}</Button>}
    >
      <DialogTitle>Cancel the booking?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Another person can then book the room on 15 January.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <DialogClose render={<Button color="secondary" />}>Keep</DialogClose>
        <DialogClose render={<Button variant="contained" />}>
          Cancel it
        </DialogClose>
      </DialogActions>
    </AlertDialog>
  ));
}
