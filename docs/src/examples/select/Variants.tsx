import { Select } from "@romardoinog/harmos-ui";

const SEASONS = [
  { value: "dry", label: "Dry season" },
  { value: "rainy", label: "Rainy season" },
];

export default function Variants() {
  return (
    <>
      <Select
        label="Outlined"
        options={SEASONS}
        defaultValue="dry"
        className="max-w-48"
      />
      <Select
        variant="filled"
        label="Filled"
        options={SEASONS}
        defaultValue="dry"
        className="max-w-48"
      />
      <Select
        variant="standard"
        label="Standard"
        options={SEASONS}
        defaultValue="dry"
        className="max-w-48"
      />
    </>
  );
}
