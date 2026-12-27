import { useState } from "react";
import { Autocomplete, type SelectOption } from "@romardoinog/harmos-ui";

const PEOPLE: ReadonlyArray<SelectOption<number>> = [
  { value: 1, label: "Ana Cruz" },
  { value: 2, label: "Ben Reyes" },
  { value: 3, label: "Carla Santos" },
  { value: 4, label: "Dan Flores" },
];

export default function Controlled() {
  const [owner, setOwner] = useState<SelectOption<number> | null>(null);
  return (
    <>
      <Autocomplete
        label="Owner of the task"
        options={PEOPLE}
        value={owner}
        onChange={(_, option) => setOwner(option)}
        className="max-w-sm"
      />
      <p className="w-full text-sm text-muted">
        Owner: {owner == null ? "nobody" : owner.label}
      </p>
    </>
  );
}
