import { Switch } from "@romardoinog/harmos-ui";

export default function Colours() {
  return (
    <>
      <Switch defaultChecked aria-label="Primary" />
      <Switch defaultChecked color="secondary" aria-label="Secondary" />
      <Switch defaultChecked color="success" aria-label="Success" />
      <Switch defaultChecked color="warning" aria-label="Warning" />
      <Switch defaultChecked color="error" aria-label="Error" />
      <Switch defaultChecked color="info" aria-label="Info" />
    </>
  );
}
