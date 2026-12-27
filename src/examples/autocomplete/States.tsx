import { Autocomplete } from "@romardoinog/harmos-ui";

const COUNTRIES = [
  { value: "jp", label: "Japan" },
  { value: "ph", label: "Philippines" },
  { value: "pt", label: "Portugal" },
];

export default function States() {
  return (
    <>
      <Autocomplete
        required
        error
        label="Country"
        helperText="Choose a country from the list."
        options={COUNTRIES}
        className="max-w-60"
      />
      <Autocomplete
        disabled
        label="Country of birth"
        helperText="Only an admin can change this."
        options={COUNTRIES}
        defaultValue={COUNTRIES[1]}
        className="max-w-60"
      />
    </>
  );
}
