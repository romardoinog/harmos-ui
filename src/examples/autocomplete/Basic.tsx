import { Autocomplete } from "@romardoinog/harmos-ui";

const CITIES = [
  { value: "baguio", label: "Baguio" },
  { value: "cebu", label: "Cebu" },
  { value: "davao", label: "Davao" },
  { value: "iloilo", label: "Iloilo", disabled: true },
  { value: "manila", label: "Manila" },
  { value: "vigan", label: "Vigan" },
];

export default function Basic() {
  return (
    <Autocomplete
      label="City"
      placeholder="Type a name"
      options={CITIES}
      noOptionsText="No city has this name"
      className="max-w-sm"
    />
  );
}
