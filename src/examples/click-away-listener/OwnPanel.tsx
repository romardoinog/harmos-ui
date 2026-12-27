import { useState } from "react";
import { Button, ClickAwayListener, Paper } from "@romardoinog/harmos-ui";

export default function OwnPanel() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <ClickAwayListener onClickAway={() => setIsOpen(false)}>
      <Button
        variant="outlined"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        Details
      </Button>
      {isOpen ? (
        <Paper className="rounded-2xl p-4 text-sm">
          Press outside to close this.
        </Paper>
      ) : null}
    </ClickAwayListener>
  );
}
