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
    <ClickAwayListener onClickAway={() => setAnchorEl(null)}>
      <div>
        <Button
          variant="outlined"
          aria-expanded={anchorEl != null}
          onClick={(event) =>
            setAnchorEl(anchorEl == null ? event.currentTarget : null)
          }
        >
          Show the note
        </Button>
        <Popper open={anchorEl != null} anchorEl={anchorEl} offset={8}>
          <Paper className="rounded-2xl p-4 text-sm">
            Press outside to close this.
          </Paper>
        </Popper>
      </div>
    </ClickAwayListener>
  );
}
