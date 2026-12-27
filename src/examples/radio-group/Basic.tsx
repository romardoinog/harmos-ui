import {
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@romardoinog/harmos-ui";

export default function Basic() {
  return (
    <FormControl label="Who can see this album?">
      <RadioGroup defaultValue="friends">
        <FormControlLabel label="Only me" control={<Radio value="me" />} />
        <FormControlLabel
          label="My friends"
          control={<Radio value="friends" />}
        />
        <FormControlLabel label="Everyone" control={<Radio value="all" />} />
      </RadioGroup>
    </FormControl>
  );
}
