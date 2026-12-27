import { Button, ButtonGroup } from "@romardoinog/harmos-ui";

export default function FullWidth() {
  return (
    <ButtonGroup fullWidth variant="contained" aria-label="Answer">
      <Button>Accept</Button>
      <Button>Decline</Button>
    </ButtonGroup>
  );
}
