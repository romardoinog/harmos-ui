import { useId } from "react";
import { Label, Switch } from "@romardoinog/harmos-ui";

export default function SettingRow() {
  const id = useId();
  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-4">
      <Label htmlFor={id}>Send me a summary each week</Label>
      <Switch id={id} defaultChecked />
    </div>
  );
}
