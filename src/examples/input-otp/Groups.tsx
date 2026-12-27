import { InputOTP } from "@romardoinog/harmos-ui";

export default function Groups() {
  return (
    <InputOTP
      label="Code from the text message"
      helperText="The code has 6 digits."
      groupSize={3}
    />
  );
}
