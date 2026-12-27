import { Button, ButtonGroup } from "@romardoinog/harmos-ui";

export default function ColoursAndSizes() {
  return (
    <>
      <ButtonGroup size="small" color="secondary" aria-label="Small actions">
        <Button>Edit</Button>
        <Button>Copy</Button>
      </ButtonGroup>
      <ButtonGroup size="medium" color="success" aria-label="Medium actions">
        <Button>Edit</Button>
        <Button>Copy</Button>
      </ButtonGroup>
      <ButtonGroup size="large" aria-label="Large actions">
        <Button>Edit</Button>
        <Button color="error">Delete</Button>
      </ButtonGroup>
    </>
  );
}
