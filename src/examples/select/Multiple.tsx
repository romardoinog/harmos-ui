import { Select } from "@romardoinog/harmos-ui";

const DAYS = [
  { value: "mon", label: "Monday" },
  { value: "tue", label: "Tuesday" },
  { value: "wed", label: "Wednesday" },
  { value: "thu", label: "Thursday" },
  { value: "fri", label: "Friday" },
];

export default function Multiple() {
  return (
    <Select
      multiple
      label="Days at the office"
      placeholder="Choose the days"
      options={DAYS}
      defaultValue={["mon", "thu"]}
      className="max-w-sm"
    />
  );
}
