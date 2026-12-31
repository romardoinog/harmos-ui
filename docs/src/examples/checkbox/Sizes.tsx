import { Checkbox, FormControlLabel } from "@romardoinog/harmos-ui";

export default function Sizes() {
  return (
    <>
      <FormControlLabel
        label="Small"
        control={<Checkbox size="small" defaultChecked />}
      />
      <FormControlLabel
        label="Medium"
        control={<Checkbox size="medium" defaultChecked />}
      />
      <FormControlLabel
        label="Large"
        control={<Checkbox size="large" defaultChecked />}
      />
    </>
  );
}
