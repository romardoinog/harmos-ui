import { useState } from "react";
import { Button, Modal, Paper, Typography } from "@romardoinog/harmos-ui";

export default function OwnWindow() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Open the window
      </Button>
      <Modal
        open={isOpen}
        onClose={close}
        aria-label="Welcome"
        className="w-full max-w-sm p-4"
      >
        <Paper className="flex flex-col items-start gap-4 p-6">
          <Typography>The modal places this block and nothing more.</Typography>
          <Button variant="contained" onClick={close}>
            Close
          </Button>
        </Paper>
      </Modal>
    </>
  );
}
