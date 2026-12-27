import { Button } from "@romardoinog/harmos-ui";

export default function Colours() {
  return (
    <>
      <Button variant="contained">Primary</Button>
      <Button variant="contained" color="secondary">
        Secondary
      </Button>
      <Button variant="contained" color="success">
        Success
      </Button>
      <Button variant="outlined" color="warning">
        Warning
      </Button>
      <Button variant="outlined" color="error">
        Error
      </Button>
    </>
  );
}
