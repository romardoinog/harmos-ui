import { Slider } from "@romardoinog/harmos-ui";

const HOURS = [
  { value: 0, label: "0 h" },
  { value: 4, label: "4 h" },
  { value: 8, label: "8 h" },
  { value: 12, label: "12 h" },
];

export default function Marks() {
  return (
    <Slider
      label="Hours of sleep"
      showValue
      defaultValue={8}
      min={0}
      max={12}
      step={1}
      marks={HOURS}
      className="max-w-sm"
    />
  );
}
