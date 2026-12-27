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

export default function ThreeAnswers() {
  const [answer, setAnswer] = useState("none");
  return (
    <>
      <AlertDialog
        maxWidth="sm"
        trigger={<Button variant="outlined">Close the letter</Button>}
      >
        <DialogTitle>Save your changes?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You changed the letter to Ana and did not save it.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <DialogClose
            render={<Button color="secondary" />}
            onClick={() => setAnswer("go back")}
          >
            Go back
          </DialogClose>
          <DialogClose
            render={<Button color="error" />}
            onClick={() => setAnswer("discard")}
          >
            Discard
          </DialogClose>
          <DialogClose
            render={<Button variant="contained" />}
            onClick={() => setAnswer("save")}
          >
            Save
          </DialogClose>
        </DialogActions>
      </AlertDialog>
      <Typography color="muted">Last answer: {answer}</Typography>
    </>
  );
}
