import { useState } from "react";
import {
  Checkbox,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@romardoinog/harmos-ui";

export default function Disabled() {
  const [isDelivery, setIsDelivery] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <FormControlLabel
        label="Deliver the order"
        control={
          <Checkbox
            checked={isDelivery}
            onChange={(_, checked) => setIsDelivery(checked)}
          />
        }
      />
      <FormControl label="Time of the delivery" disabled={!isDelivery}>
        <RadioGroup row defaultValue="morning">
          <FormControlLabel
            label="Morning"
            control={<Radio value="morning" />}
          />
          <FormControlLabel
            label="Evening"
            control={<Radio value="evening" />}
          />
        </RadioGroup>
      </FormControl>
    </div>
  );
}
