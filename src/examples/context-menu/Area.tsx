import { useState } from "react";
import {
  ContextMenu,
  Link,
  MenuItem,
  Paper,
  Typography,
} from "@romardoinog/harmos-ui";

export default function Area() {
  const [action, setAction] = useState("none");
  return (
    <>
      <ContextMenu
        trigger={
          <Paper className="grid min-h-40 w-full select-none place-content-center gap-1 p-4 text-center">
            <Link href="#api">Letter to Ana</Link>
            <Typography variant="body2" color="muted">
              Right-click here, or press and hold on a phone.
            </Typography>
          </Paper>
        }
      >
        <MenuItem onClick={() => setAction("copy")}>Copy</MenuItem>
        <MenuItem onClick={() => setAction("print")}>Print</MenuItem>
        <MenuItem disabled>Paste</MenuItem>
      </ContextMenu>
      <Typography color="muted">Last action: {action}</Typography>
    </>
  );
}
