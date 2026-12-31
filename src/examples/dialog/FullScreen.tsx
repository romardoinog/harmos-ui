import { useId, useState } from "react";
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
  const [isOpen, setIsOpen] = useState(false);
  const formId = useId();
  const close = () => setIsOpen(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Write a review
      </Button>
      <Dialog fullScreen={isPhone} open={isOpen} onClose={close}>
        <DialogTitle>Write a review</DialogTitle>
        <DialogContent
          className="flex flex-col gap-4"
          render={<form id={formId} action={close} />}
        >
          <TextField name="title" label="Title" />
          <TextField name="review" label="Your review" multiline minRows={5} />
        </DialogContent>
        <DialogActions>
          <DialogClose render={<Button color="secondary" />}>
            Cancel
          </DialogClose>
          <Button type="submit" form={formId} variant="contained">
            Send
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
