import { NumberField } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <>
      <NumberField label="Outlined" defaultValue={1} className="max-w-48" />
      <NumberField
        variant="filled"
        label="Filled"
        defaultValue={1}
        className="max-w-48"
      />
      <NumberField
        variant="standard"
        label="Standard"
        defaultValue={1}
        className="max-w-48"
      />
    </>
  );
}
