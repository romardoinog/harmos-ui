import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";

export default function Sizes() {
  return (
    <>
      <FormControlLabel
        label="Small"
        control={<Switch size="small" defaultChecked />}
      />
      <FormControlLabel
        label="Medium"
        control={<Switch size="medium" defaultChecked />}
      />
    </>
  );
}
