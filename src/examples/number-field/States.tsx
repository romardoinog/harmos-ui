import { NumberField } from "@romardoinog/harmos-ui";

export default function States() {
  return (
    <>
      <NumberField
        error
        required
        label="Age"
        helperText="Enter your age."
        className="max-w-48"
      />
      <NumberField
        disabled
        label="Seats"
        helperText="The table is full."
        defaultValue={6}
        className="max-w-48"
      />
      <NumberField
        readOnly
        label="Points"
        helperText="We count them for you."
        defaultValue={240}
        className="max-w-48"
      />
    </>
  );
}
