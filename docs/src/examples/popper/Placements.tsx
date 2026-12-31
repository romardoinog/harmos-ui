import { useState } from "react";
import { Button, Paper, Popper } from "@romardoinog/harmos-ui";

const PLACEMENTS = ["top", "right", "bottom", "left"] as const;

export default function Placements() {
  const [placement, setPlacement] =
    useState<(typeof PLACEMENTS)[number]>("top");
  const [anchorEl, setAnchorEl] = useState<Element | null>(null);
  return (
    <>
      {PLACEMENTS.map((side) => (
        <Button
          key={side}
          variant="outlined"
          onClick={(event) => {
            const button = event.currentTarget;
            setPlacement(side);
            setAnchorEl(button === anchorEl ? null : button);
          }}
        >
          {side}
        </Button>
      ))}
      <Popper
        open={anchorEl != null}
        anchorEl={anchorEl}
        placement={placement}
        offset={8}
      >
        <Paper className="rounded-xl px-4 py-2 text-sm">{placement}</Paper>
      </Popper>
    </>
  );
}
