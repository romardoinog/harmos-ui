import { FormControlLabel, FormGroup, Switch } from "@romardoinog/harmos-ui";

export default function Basic() {
  return (
    <FormGroup>
      <FormControlLabel
        label="Dark mode at night"
        control={<Switch defaultChecked />}
      />
      <FormControlLabel label="Large text" control={<Switch />} />
      <FormControlLabel
        label="Save on this phone"
        control={<Switch disabled />}
      />
    </FormGroup>
  );
}
