import { useState } from "react";
import {
  FormControlLabel,
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
  Switch,
} from "@romardoinog/harmos-ui";

export default function Locked() {
  const [isLocked, setIsLocked] = useState(true);
  return (
    <>
      <FormControlLabel
        label="Lock the sizes"
        control={
          <Switch
            checked={isLocked}
            onChange={(_, checked) => setIsLocked(checked)}
          />
        }
      />
      <ResizableGroup className="h-48 rounded-2xl border border-line bg-card">
        <ResizablePanel defaultSize={50} minSize={25} className="p-4">
          Old text
        </ResizablePanel>
        <ResizableHandle
          withGrip={!isLocked}
          disabled={isLocked}
          aria-label="Resize the old text"
        />
        <ResizablePanel defaultSize={50} minSize={25} className="p-4">
          New text
        </ResizablePanel>
      </ResizableGroup>
    </>
  );
}
