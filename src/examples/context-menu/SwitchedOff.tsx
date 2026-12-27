import { useState } from "react";
import {
  ContextMenu,
  FormControlLabel,
  Link,
  MenuItem,
  Paper,
  Switch,
} from "@romardoinog/harmos-ui";

export default function SwitchedOff() {
  const [isOn, setIsOn] = useState(false);
  return (
    <>
      <FormControlLabel
        label="Menu of the app"
        control={
          <Switch checked={isOn} onChange={(_, checked) => setIsOn(checked)} />
        }
      />
      <ContextMenu
        disabled={!isOn}
        trigger={
          <Paper className="grid min-h-32 w-full place-items-center p-4">
            <Link href="#api">Right-click this link</Link>
          </Paper>
        }
      >
        <MenuItem>Add to the reading list</MenuItem>
        <MenuItem>Send to a friend</MenuItem>
      </ContextMenu>
    </>
  );
}
