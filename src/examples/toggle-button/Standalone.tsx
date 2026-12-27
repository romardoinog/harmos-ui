import { useState } from "react";
import { ToggleButton } from "@romardoinog/harmos-ui";

import { Pin } from "lucide-react";

export default function Standalone() {
  const [isPinned, setIsPinned] = useState(false);
  return (
    <>
      <ToggleButton
        pressed={isPinned}
        onPressedChange={(_, pressed) => setIsPinned(pressed)}
      >
        <Pin />
        Pin this note
      </ToggleButton>
      <span className="text-sm text-muted">
        {isPinned ? "The note stays on top." : "The note moves down."}
      </span>
    </>
  );
}
