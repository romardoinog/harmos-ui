import { useState } from "react";
import { Button, Collapse, Paper, Typography } from "@romardoinog/harmos-ui";

export default function MoreDetails() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Paper className="w-full max-w-sm p-4">
      <Typography variant="subtitle1">Order 1042</Typography>
      <Collapse in={isOpen}>
        <Typography variant="body2" color="muted" className="pt-2">
          Two books and one pen. The parcel leaves on Friday.
        </Typography>
      </Collapse>
      <Button
        variant="outlined"
        className="mt-3"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? "Show less" : "Show more"}
      </Button>
    </Paper>
  );
}
