import { Avatar, HoverCard, Link, Typography } from "@romardoinog/harmos-ui";

export default function PersonInText() {
  return (
    <Typography>
      The next talk is by{" "}
      <HoverCard
        trigger={
          <Link href="#api" underline="always">
            Ana Cruz
          </Link>
        }
      >
        <div className="flex items-start gap-3">
          <Avatar>AC</Avatar>
          <div className="min-w-0">
            <Typography variant="subtitle2">Ana Cruz</Typography>
            <Typography variant="body2" color="muted">
              Writes about gardens. Gave four talks in 2026.
            </Typography>
          </div>
        </div>
      </HoverCard>
      .
    </Typography>
  );
}
