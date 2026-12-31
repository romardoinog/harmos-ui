import { Button, Popover } from "@romardoinog/harmos-ui";

const PLACEMENTS = ["top", "right", "bottom", "left", "bottom-end"] as const;

export default function Placements() {
  return PLACEMENTS.map((placement) => (
    <Popover
      key={placement}
      aria-label={`Placement ${placement}`}
      placement={placement}
      trigger={<Button variant="outlined">{placement}</Button>}
    >
      This is the placement {placement}.
    </Popover>
  ));
}
