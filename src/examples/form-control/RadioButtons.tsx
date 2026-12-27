import {
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@romardoinog/harmos-ui";

export default function RadioButtons() {
  return (
    <FormControl label="Send the report" helperText="We send it at 8:00.">
      <RadioGroup defaultValue="week">
        <FormControlLabel label="Every day" control={<Radio value="day" />} />
        <FormControlLabel label="Every week" control={<Radio value="week" />} />
        <FormControlLabel
          label="Every month"
          control={<Radio value="month" />}
        />
      </RadioGroup>
    </FormControl>
  );
}
