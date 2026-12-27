import { useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";

import { Circle, Square, Triangle } from "lucide-react";

export default function Vertical() {
  const [shape, setShape] = useState<string | null>("circle");
  return (
    <ToggleButtonGroup
      exclusive
      orientation="vertical"
      aria-label="Shape"
      value={shape}
      onChange={(_, value) => setShape(value)}
    >
      <ToggleButton value="circle" aria-label="Circle">
        <Circle />
      </ToggleButton>
      <ToggleButton value="square" aria-label="Square">
        <Square />
      </ToggleButton>
      <ToggleButton value="triangle" aria-label="Triangle">
        <Triangle />
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
