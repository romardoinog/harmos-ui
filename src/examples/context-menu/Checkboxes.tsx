import { useState } from "react";
import {
  ContextMenu,
  Link,
  MenuCheckboxItem,
  Paper,
  Typography,
} from "@romardoinog/harmos-ui";

export default function Checkboxes() {
  const [hasPicture, setHasPicture] = useState(true);
  const [hasDate, setHasDate] = useState(false);
  return (
    <ContextMenu
      trigger={
        <Paper className="flex w-full max-w-sm select-none flex-col gap-2 p-4">
          {hasPicture ? (
            <img src="/images/sea.svg" alt="The sea" className="rounded-lg" />
          ) : null}
          <Link href="#api">A day at the sea</Link>
          {hasDate ? (
            <Typography variant="body2" color="muted">
              15 January 2027
            </Typography>
          ) : null}
        </Paper>
      }
    >
      <MenuCheckboxItem
        checked={hasPicture}
        onChange={(_, checked) => setHasPicture(checked)}
      >
        Show the picture
      </MenuCheckboxItem>
      <MenuCheckboxItem
        checked={hasDate}
        onChange={(_, checked) => setHasDate(checked)}
      >
        Show the date
      </MenuCheckboxItem>
    </ContextMenu>
  );
}
