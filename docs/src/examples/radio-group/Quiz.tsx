import { useState } from "react";
import {
  Button,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@romardoinog/harmos-ui";

const PLANETS = ["Venus", "Mars", "Jupiter"] as const;

export default function Quiz() {
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState<string | null>(null);

  let helperText = "Choose one answer.";
  if (checked === "Jupiter") helperText = "That is right.";
  else if (checked != null) helperText = "That is wrong. Try again.";

  return (
    <div className="flex flex-col items-start gap-4">
      <FormControl
        label="Which planet is the largest?"
        error={checked != null && checked !== "Jupiter"}
        helperText={helperText}
      >
        <RadioGroup value={answer} onChange={(_, value) => setAnswer(value)}>
          {PLANETS.map((planet) => (
            <FormControlLabel
              key={planet}
              label={planet}
              control={<Radio value={planet} />}
            />
          ))}
        </RadioGroup>
      </FormControl>
      <Button
        variant="outlined"
        disabled={answer === ""}
        onClick={() => setChecked(answer)}
      >
        Check the answer
      </Button>
    </div>
  );
}
