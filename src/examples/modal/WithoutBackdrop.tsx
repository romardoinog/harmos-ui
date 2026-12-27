import { useState } from "react";
import { Button, Modal, Paper, Typography } from "@romardoinog/harmos-ui";

export default function WithoutBackdrop() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Open without a backdrop
      </Button>
      <Modal
        open={isOpen}
        onClose={close}
        hideBackdrop
        aria-label="Colours of the page"
        className="w-full max-w-sm p-4"
      >
        <Paper
          variant="elevation"
          elevation={3}
          className="flex flex-col items-start gap-4 p-6"
        >
          <Typography>You see the page in its own colours.</Typography>
          <Button variant="contained" onClick={close}>
            Done
          </Button>
        </Paper>
      </Modal>
    </>
  );
}
