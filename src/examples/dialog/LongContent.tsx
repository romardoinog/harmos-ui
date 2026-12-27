import {
  Button,
  Dialog,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogTitle,
  Typography,
} from "@romardoinog/harmos-ui";

const RULES = Array.from({ length: 20 }, (_, index) => `Rule ${index + 1}`);

export default function LongContent() {
  return (
    <Dialog
      maxWidth="md"
      trigger={<Button variant="outlined">Read the rules</Button>}
    >
      <DialogTitle>Rules of the library</DialogTitle>
      <DialogContent>
        {RULES.map((rule) => (
          <Typography key={rule} gutterBottom>
            {rule}: bring each book back on time, so that the next person can
            read it.
          </Typography>
        ))}
      </DialogContent>
      <DialogActions>
        <DialogClose render={<Button variant="contained" />}>Close</DialogClose>
      </DialogActions>
    </Dialog>
  );
}
