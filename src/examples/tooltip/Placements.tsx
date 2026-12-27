import { Button, Tooltip } from "@romardoinog/harmos-ui";

const PLACEMENTS = ["top", "right", "bottom", "left", "top-start"] as const;

export default function Placements() {
  return PLACEMENTS.map((placement) => (
    <Tooltip key={placement} title="A short text" placement={placement}>
      <Button variant="outlined">{placement}</Button>
    </Tooltip>
  ));
}
