import { useState } from "react";
import { Button, Menu, MenuItem, Typography } from "@romardoinog/harmos-ui";

import { ChevronDown } from "lucide-react";

export default function Actions() {
  const [action, setAction] = useState("none");
  return (
    <>
      <Menu
        trigger={
          <Button variant="outlined" endIcon={<ChevronDown />}>
            Edit
          </Button>
        }
      >
        <MenuItem onClick={() => setAction("copy")}>Copy</MenuItem>
        <MenuItem onClick={() => setAction("paste")}>Paste</MenuItem>
        <MenuItem disabled>Undo</MenuItem>
      </Menu>
      <Typography color="muted">Last action: {action}</Typography>
    </>
  );
}
