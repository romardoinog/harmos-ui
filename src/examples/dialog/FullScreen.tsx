import {
  Button,
  Dialog,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogTitle,
  TextField,
  useMediaQuery,
} from "@romardoinog/harmos-ui";

export default function FullScreen() {
  const isPhone = useMediaQuery("(max-width: 40rem)");
  return (
    <Dialog
      fullScreen={isPhone}
      trigger={<Button variant="outlined">Write a review</Button>}
    >
      <DialogTitle>Write a review</DialogTitle>
      <DialogContent className="flex flex-col gap-4">
        <TextField label="Title" />
        <TextField label="Your review" multiline minRows={5} />
      </DialogContent>
      <DialogActions>
        <DialogClose render={<Button color="secondary" />}>Cancel</DialogClose>
        <DialogClose render={<Button variant="contained" />}>Send</DialogClose>
      </DialogActions>
    </Dialog>
  );
}
