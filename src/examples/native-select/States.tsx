import { NativeSelect } from "@romardoinog/harmos-ui";

const ROOMS = [
  { value: "a", label: "Room A" },
  { value: "b", label: "Room B (full)", disabled: true },
  { value: "c", label: "Room C" },
];

export default function States() {
  return (
    <>
      <NativeSelect
        error
        label="Room of the workshop"
        placeholder="Choose a room"
        helperText="Choose a room to continue."
        options={ROOMS}
        className="max-w-60"
      />
      <NativeSelect
        disabled
        label="Room of the lunch"
        helperText="The lunch has a fixed room."
        options={ROOMS}
        defaultValue="c"
        className="max-w-60"
      />
    </>
  );
}
