import { Button, Collapsible, Typography } from "@romardoinog/harmos-ui";

export default function Details() {
  return (
    <Collapsible
      defaultOpen
      className="w-full max-w-sm"
      trigger={<Button variant="outlined">Delivery details</Button>}
    >
      <Typography variant="body2" color="muted" className="pt-3">
        The parcel leaves on Monday and arrives on Wednesday. A neighbour can
        take it for you.
      </Typography>
    </Collapsible>
  );
}
