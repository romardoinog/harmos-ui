import { useState } from "react";
import {
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
} from "@romardoinog/harmos-ui";

export default function ReadSizes() {
  const [listSize, setListSize] = useState(40);
  return (
    <>
      <ResizableGroup
        className="h-48 rounded-2xl border border-line bg-card"
        onChange={({ list = 0 }) => setListSize(list)}
      >
        <ResizablePanel id="list" defaultSize={40} minSize={25} className="p-4">
          Tasks
        </ResizablePanel>
        <ResizableHandle withGrip aria-label="Resize the list of tasks" />
        <ResizablePanel id="task" defaultSize={60} minSize={25} className="p-4">
          Order paper
        </ResizablePanel>
      </ResizableGroup>
      <p className="text-sm text-muted">
        The list takes {Math.round(listSize)}% of the width.
      </p>
    </>
  );
}
