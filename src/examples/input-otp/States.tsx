import { InputOTP } from "@romardoinog/harmos-ui";

export default function States() {
  return (
    <>
      <InputOTP
        error
        label="Login code"
        helperText="This code is too old. Ask for a new one."
        defaultValue="482913"
      />
      <InputOTP
        disabled
        label="Code of the second device"
        helperText="Add a second device first."
      />
    </>
  );
}
