import { Avatar, Badge, Typography } from "@romardoinog/harmos-ui";

export default function OnlineState() {
  return (
    <>
      <Badge
        variant="dot"
        color="success"
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        // The badge sits on the corner of a square. The edge of a circle is 6px further in.
        classes={{ badge: "right-1.5 bottom-1.5" }}
      >
        <Avatar src="/images/sea.svg" alt="" />
      </Badge>
      <div>
        <Typography variant="subtitle2">Ben Reyes</Typography>
        <Typography variant="body2" color="muted">
          Online
        </Typography>
      </div>
    </>
  );
}
