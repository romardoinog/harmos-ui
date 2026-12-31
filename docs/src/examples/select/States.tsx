import { Select } from "@romardoinog/harmos-ui";

const TIMES = [
  { value: "9", label: "9:00" },
  { value: "11", label: "11:00 (full)", disabled: true },
  { value: "14", label: "14:00" },
];

export default function States() {
  return (
    <>
      <Select
        required
        error
        label="Time of the visit"
        placeholder="Choose a time"
        helperText="Choose a time to continue."
        options={TIMES}
        className="max-w-60"
      />
      <Select
        disabled
        label="Time of the tour"
        helperText="The tour has a fixed time."
        options={TIMES}
        defaultValue="14"
        className="max-w-60"
      />
    </>
  );
}
