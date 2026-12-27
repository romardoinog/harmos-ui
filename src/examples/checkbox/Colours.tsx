import { Checkbox } from "@romardoinog/harmos-ui";

export default function Colours() {
  return (
    <>
      <Checkbox defaultChecked aria-label="Primary" />
      <Checkbox defaultChecked color="secondary" aria-label="Secondary" />
      <Checkbox defaultChecked color="success" aria-label="Success" />
      <Checkbox defaultChecked color="warning" aria-label="Warning" />
      <Checkbox defaultChecked color="error" aria-label="Error" />
      <Checkbox defaultChecked color="info" aria-label="Info" />
    </>
  );
}
