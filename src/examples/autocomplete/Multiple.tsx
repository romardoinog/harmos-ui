import { Autocomplete } from "@romardoinog/harmos-ui";

const SKILLS = [
  { value: "cooking", label: "Cooking" },
  { value: "drawing", label: "Drawing" },
  { value: "driving", label: "Driving" },
  { value: "first-aid", label: "First aid" },
  { value: "gardening", label: "Gardening" },
  { value: "teaching", label: "Teaching" },
];

export default function Multiple() {
  return (
    <Autocomplete
      multiple
      label="Skills"
      placeholder="Add a skill"
      options={SKILLS}
      defaultValue={SKILLS.slice(0, 2)}
      clearLabel="Remove"
      className="max-w-sm"
    />
  );
}
