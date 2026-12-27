import { useState } from "react";
import {
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@romardoinog/harmos-ui";

const WAYS = [
  { value: "pickup", label: "Pick it up", price: "Free" },
  { value: "standard", label: "Standard, 3 days", price: "₱80" },
  { value: "express", label: "Express, 1 day", price: "₱180" },
] as const;

export default function Delivery() {
  const [chosen, setChosen] = useState("standard");
  const way = WAYS.find(({ value }) => value === chosen);
  return (
    <FormControl label="Delivery" helperText={`Price: ${way?.price ?? "none"}`}>
      <RadioGroup value={chosen} onChange={(_, value) => setChosen(value)}>
        {WAYS.map(({ value, label }) => (
          <FormControlLabel
            key={value}
            label={label}
            control={<Radio value={value} />}
          />
        ))}
      </RadioGroup>
    </FormControl>
  );
}
