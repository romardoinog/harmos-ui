import { ToggleButton } from "@romardoinog/harmos-ui";

export default function ColoursAndSizes() {
  return (
    <>
      <ToggleButton size="small" defaultPressed>
        Small
      </ToggleButton>
      <ToggleButton size="medium" color="success" defaultPressed>
        Medium
      </ToggleButton>
      <ToggleButton size="large" color="error" defaultPressed>
        Large
      </ToggleButton>
      <ToggleButton disabled>Disabled</ToggleButton>
    </>
  );
}
