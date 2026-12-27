import { Button, ButtonGroup } from "@romardoinog/harmos-ui";

export default function Vertical() {
  return (
    <ButtonGroup orientation="vertical" aria-label="Order of the task">
      <Button>Move up</Button>
      <Button>Move down</Button>
      <Button disabled>Move to the end</Button>
    </ButtonGroup>
  );
}
