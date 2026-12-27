import {
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
} from "@romardoinog/harmos-ui";

export default function Checkboxes() {
  return (
    <FormControl
      label="Extras for the room"
      helperText="You can change this until the day before."
    >
      <FormGroup>
        <FormControlLabel
          label="Breakfast"
          control={<Checkbox defaultChecked />}
        />
        <FormControlLabel label="Parking place" control={<Checkbox />} />
        <FormControlLabel label="Bed for a child" control={<Checkbox />} />
      </FormGroup>
    </FormControl>
  );
}
