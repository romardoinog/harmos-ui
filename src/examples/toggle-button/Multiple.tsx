import { useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";

import { Bold, Italic, Underline } from "lucide-react";

export default function Multiple() {
  const [styles, setStyles] = useState<ReadonlyArray<string>>(["font-bold"]);
  return (
    <>
      <ToggleButtonGroup
        aria-label="Text style"
        value={styles}
        onChange={(_, value) => setStyles(value)}
      >
        <ToggleButton value="font-bold" aria-label="Bold">
          <Bold />
        </ToggleButton>
        <ToggleButton value="italic" aria-label="Italic">
          <Italic />
        </ToggleButton>
        <ToggleButton value="underline" aria-label="Underline">
          <Underline />
        </ToggleButton>
      </ToggleButtonGroup>
      <span className={styles.join(" ")}>A line of text</span>
    </>
  );
}
