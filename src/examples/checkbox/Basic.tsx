import { Checkbox, FormControlLabel, FormGroup } from "@romardoinog/harmos-ui";

export default function Basic() {
  return (
    <FormGroup>
      <FormControlLabel
        label="Send me a receipt"
        control={<Checkbox defaultChecked />}
      />
      <FormControlLabel label="Wrap it as a gift" control={<Checkbox />} />
      <FormControlLabel label="Deliver today" control={<Checkbox disabled />} />
      <FormControlLabel
        label="Pack it safely"
        control={<Checkbox disabled defaultChecked />}
      />
    </FormGroup>
  );
}
