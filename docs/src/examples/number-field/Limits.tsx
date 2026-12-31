import { NumberField } from "@romardoinog/harmos-ui";

export default function Limits() {
  return (
    <>
      <NumberField
        label="Guests"
        helperText="From 1 to 8"
        defaultValue={2}
        min={1}
        max={8}
        className="max-w-48"
      />
      <NumberField
        label="Minutes"
        helperText="In steps of 15"
        defaultValue={30}
        min={0}
        step={15}
        className="max-w-48"
      />
    </>
  );
}
