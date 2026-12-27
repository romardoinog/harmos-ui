import { Button } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <>
      <Button variant="contained">Contained</Button>
      <Button variant="outlined">Outlined</Button>
      <Button variant="text">Text</Button>
      <Button variant="contained" disabled>
        Disabled
      </Button>
    </>
  );
}
