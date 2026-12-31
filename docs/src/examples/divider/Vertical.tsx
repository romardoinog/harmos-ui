import { Divider, IconButton, Paper } from "@romardoinog/harmos-ui";

import { Bold, Italic, Link2, List } from "lucide-react";

export default function Vertical() {
  return (
    // The corner of a small button plus the 5px of padding and border, so both curves run parallel.
    <Paper className="flex items-center gap-1 rounded-[calc(var(--radius-xl)+0.3125rem*var(--corner-scale,1))] p-1">
      <IconButton size="small" aria-label="Bold">
        <Bold />
      </IconButton>
      <IconButton size="small" aria-label="Italic">
        <Italic />
      </IconButton>
      <Divider orientation="vertical" variant="middle" />
      <IconButton size="small" aria-label="Add a link">
        <Link2 />
      </IconButton>
      <IconButton size="small" aria-label="Add a list">
        <List />
      </IconButton>
    </Paper>
  );
}
