import { useState } from "react";
import { FormControlLabel, FormGroup, Switch } from "@romardoinog/harmos-ui";

export default function Settings() {
  const [isOn, setIsOn] = useState(true);
  return (
    <FormGroup className="w-full max-w-sm">
      <FormControlLabel
        label="Send me reminders"
        labelPlacement="start"
        className="w-full justify-between"
        control={
          <Switch checked={isOn} onChange={(_, checked) => setIsOn(checked)} />
        }
      />
      <FormControlLabel
        label="On my phone"
        labelPlacement="start"
        className="w-full justify-between"
        control={<Switch defaultChecked disabled={!isOn} />}
      />
      <FormControlLabel
        label="By email"
        labelPlacement="start"
        className="w-full justify-between"
        control={<Switch disabled={!isOn} />}
      />
    </FormGroup>
  );
}
