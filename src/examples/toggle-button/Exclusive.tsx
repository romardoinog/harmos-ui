import { useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";

export default function Exclusive() {
  const [size, setSize] = useState<string | null>("medium");
  return (
    <>
      <ToggleButtonGroup
        exclusive
        aria-label="Size of the shirt"
        value={size}
        onChange={(_, value) => setSize(value)}
      >
        <ToggleButton value="small">Small</ToggleButton>
        <ToggleButton value="medium">Medium</ToggleButton>
        <ToggleButton value="large">Large</ToggleButton>
      </ToggleButtonGroup>
      <span className="text-sm text-muted">Value: {size ?? "null"}</span>
    </>
  );
}
