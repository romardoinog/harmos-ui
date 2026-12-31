import { HoverCard, Link, Typography } from "@romardoinog/harmos-ui";

// The side links stand at the ends of the row, so that no card covers another link.
const PLACEMENTS = ["left", "top", "bottom-start", "right"] as const;

export default function Placements() {
  return PLACEMENTS.map((placement) => (
    <HoverCard
      key={placement}
      placement={placement}
      className="w-56"
      trigger={<Link href="#api">{placement}</Link>}
    >
      <Typography variant="body2">
        This card has the placement {placement}.
      </Typography>
    </HoverCard>
  ));
}
