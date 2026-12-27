import { Checkbox, FormControlLabel } from "@romardoinog/harmos-ui";

const PLACES = ["end", "start", "top", "bottom"] as const;

export default function LabelPlacement() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      {PLACES.map((place) => (
        <FormControlLabel
          key={place}
          label={place}
          labelPlacement={place}
          control={<Checkbox defaultChecked />}
        />
      ))}
    </div>
  );
}
