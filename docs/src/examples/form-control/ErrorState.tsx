import { useState } from "react";
import {
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
} from "@romardoinog/harmos-ui";

const DAYS = ["Monday", "Wednesday", "Friday"] as const;

export default function ErrorState() {
  const [chosen, setChosen] = useState<ReadonlyArray<string>>(["Monday"]);
  const toggle = (day: string, checked: boolean) => {
    if (checked) setChosen([...chosen, day]);
    else setChosen(chosen.filter((item) => item !== day));
  };
  return (
    <FormControl
      label="Days of the course"
      error={chosen.length < 2}
      helperText="Choose at least 2 days."
    >
      <FormGroup>
        {DAYS.map((day) => (
          <FormControlLabel
            key={day}
            label={day}
            control={
              <Checkbox
                checked={chosen.includes(day)}
                onChange={(_, checked) => toggle(day, checked)}
              />
            }
          />
        ))}
      </FormGroup>
    </FormControl>
  );
}
