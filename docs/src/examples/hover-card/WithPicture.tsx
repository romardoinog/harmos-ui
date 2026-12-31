import { HoverCard, Link, Typography } from "@romardoinog/harmos-ui";

export default function WithPicture() {
  return (
    <HoverCard
      className="w-80 p-0"
      trigger={
        <Link href="#api" underline="always">
          Walk on the blue hills
        </Link>
      }
    >
      <img
        src="/images/hill.svg"
        alt="Blue hills below the sun"
        className="h-44 w-full object-cover"
      />
      <div className="p-4">
        <Typography variant="subtitle2">Walk on the blue hills</Typography>
        <Typography variant="body2" color="muted">
          Two hours, easy. The path starts at the old bridge.
        </Typography>
      </div>
    </HoverCard>
  );
}
