import { FormControlLabel, Radio, RadioGroup } from "@romardoinog/harmos-ui";

export default function ColoursAndSizes() {
  return (
    <RadioGroup row defaultValue="low" aria-label="Priority">
      <FormControlLabel
        label="Low"
        control={<Radio value="low" size="small" color="success" />}
      />
      <FormControlLabel
        label="Normal"
        control={<Radio value="normal" size="medium" color="warning" />}
      />
      <FormControlLabel
        label="High"
        control={<Radio value="high" size="large" color="error" />}
      />
    </RadioGroup>
  );
}
