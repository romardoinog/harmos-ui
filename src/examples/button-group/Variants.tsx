import { Button, ButtonGroup } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <>
      <ButtonGroup aria-label="Outlined actions">
        <Button>Copy</Button>
        <Button>Move</Button>
        <Button>Share</Button>
      </ButtonGroup>
      <ButtonGroup variant="contained" aria-label="Contained actions">
        <Button>Copy</Button>
        <Button>Move</Button>
        <Button>Share</Button>
      </ButtonGroup>
      <ButtonGroup variant="text" aria-label="Text actions">
        <Button>Copy</Button>
        <Button>Move</Button>
        <Button>Share</Button>
      </ButtonGroup>
    </>
  );
}
