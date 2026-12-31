import { useState } from "react";
import { Button, Collapsible, Paper, Typography } from "@romardoinog/harmos-ui";

export default function ShowMore() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Paper className="w-full max-w-sm p-5">
      <Typography variant="subtitle1">Order 1042</Typography>
      <Typography variant="body2" color="muted" className="mb-3">
        Three books for Ana Cruz
      </Typography>
      <Collapsible
        open={isOpen}
        onChange={(_, open) => setIsOpen(open)}
        trigger={
          <Button size="small" variant="outlined">
            {isOpen ? "Hide the books" : "Show the books"}
          </Button>
        }
      >
        <ul className="flex flex-col gap-1 pt-3 text-sm">
          <li>Emma</li>
          <li>Dracula</li>
          <li>Noli Me Tángere</li>
        </ul>
      </Collapsible>
    </Paper>
  );
}
