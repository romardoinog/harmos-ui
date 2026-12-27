import { TextField } from "@romardoinog/harmos-ui";

export default function States() {
  return (
    <>
      <TextField
        required
        type="tel"
        label="Phone"
        placeholder="0917 000 0000"
        helperText="We call only about your order."
        className="max-w-52"
      />
      <TextField
        disabled
        label="Shop"
        defaultValue="Main street"
        helperText="There is only one shop."
        className="max-w-52"
      />
      <TextField
        readOnly
        label="Order number"
        defaultValue="1042"
        helperText="You can copy this number."
        className="max-w-52"
      />
    </>
  );
}
