import { InputOTP } from "@romardoinog/harmos-ui";

export default function Sizes() {
  return (
    <>
      <InputOTP size="small" label="Small" length={4} defaultValue="1234" />
      <InputOTP size="medium" label="Medium" length={4} defaultValue="1234" />
      <InputOTP size="large" label="Large" length={4} defaultValue="1234" />
    </>
  );
}
