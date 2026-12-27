import { useState } from "react";
import {
  Collapse,
  FormControlLabel,
  Switch,
  TextField,
} from "@romardoinog/harmos-ui";

export default function KeepState() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <div className="w-full max-w-sm">
      <FormControlLabel
        label="Add a note"
        control={
          <Switch
            checked={isOpen}
            onChange={(_, checked) => setIsOpen(checked)}
          />
        }
      />
      <Collapse in={isOpen} keepMounted className="-mx-1">
        <div className="p-1 pt-4">
          <TextField label="Note" defaultValue="Ring the bell twice." />
        </div>
      </Collapse>
    </div>
  );
}
