import { NativeSelect } from "@romardoinog/harmos-ui";

const FLOORS = [
  { value: "ground", label: "Ground floor" },
  { value: "first", label: "First floor" },
];

export default function Variants() {
  return (
    <>
      <NativeSelect label="Outlined" options={FLOORS} className="max-w-48" />
      <NativeSelect
        variant="filled"
        label="Filled"
        options={FLOORS}
        className="max-w-48"
      />
      <NativeSelect
        variant="standard"
        label="Standard"
        options={FLOORS}
        className="max-w-48"
      />
    </>
  );
}
