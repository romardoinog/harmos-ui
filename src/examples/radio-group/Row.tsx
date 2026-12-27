import {
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@romardoinog/harmos-ui";

export default function Row() {
  return (
    <FormControl label="Size" helperText="Large is sold out.">
      <RadioGroup row defaultValue="medium">
        <FormControlLabel label="Small" control={<Radio value="small" />} />
        <FormControlLabel label="Medium" control={<Radio value="medium" />} />
        <FormControlLabel
          label="Large"
          control={<Radio value="large" disabled />}
        />
      </RadioGroup>
    </FormControl>
  );
}
