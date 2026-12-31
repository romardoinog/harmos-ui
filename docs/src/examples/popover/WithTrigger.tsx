import { Button, Popover, Typography } from "@romardoinog/harmos-ui";

export default function WithTrigger() {
  return (
    <Popover
      aria-label="Room details"
      trigger={<Button variant="outlined">Room details</Button>}
      className="w-64"
    >
      <Typography variant="subtitle2">Room 12</Typography>
      <Typography variant="body2" color="muted">
        Second floor, 8 seats, one screen
      </Typography>
    </Popover>
  );
}
