import { HoverCard, Link, Typography } from "@romardoinog/harmos-ui";

export default function Delays() {
  return (
    <>
      <HoverCard
        enterDelay={0}
        leaveDelay={0}
        trigger={<Link href="#api">No delay</Link>}
      >
        <Typography variant="body2">Opens and closes at once.</Typography>
      </HoverCard>
      <HoverCard trigger={<Link href="#api">Default delay</Link>}>
        <Typography variant="body2">
          Opens after 500 milliseconds and closes after 200.
        </Typography>
      </HoverCard>
      <HoverCard
        enterDelay={1000}
        leaveDelay={500}
        trigger={<Link href="#api">Long delay</Link>}
      >
        <Typography variant="body2">
          Opens after one second and closes after half a second.
        </Typography>
      </HoverCard>
    </>
  );
}
