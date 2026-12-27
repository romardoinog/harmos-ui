import { useState } from "react";
import {
  Button,
  ClickAwayListener,
  Paper,
  Popper,
} from "@romardoinog/harmos-ui";

export default function PressOutside() {
  const [anchorEl, setAnchorEl] = useState<Element | null>(null);
  return (
    <>
      <Button
        variant="outlined"
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        Show the note
      </Button>
      <Popper open={anchorEl != null} anchorEl={anchorEl} offset={8}>
        <ClickAwayListener onClickAway={() => setAnchorEl(null)}>
          <Paper className="rounded-2xl p-4 text-sm">
            Press outside to close this.
          </Paper>
        </ClickAwayListener>
      </Popper>
    </>
  );
}
