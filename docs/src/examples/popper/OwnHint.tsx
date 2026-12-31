import { useState } from "react";
import { Button, Paper, Popper } from "@romardoinog/harmos-ui";

export default function OwnHint() {
  const [anchorEl, setAnchorEl] = useState<Element | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        ref={setAnchorEl}
        variant="outlined"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? "Hide the hint" : "Show the hint"}
      </Button>
      <Popper open={isOpen} anchorEl={anchorEl} offset={8}>
        <Paper className="rounded-2xl p-4 text-sm">
          The focus stays on the button.
        </Paper>
      </Popper>
    </>
  );
}
