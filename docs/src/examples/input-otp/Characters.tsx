import { InputOTP } from "@romardoinog/harmos-ui";

export default function Characters() {
  return (
    <>
      <InputOTP
        label="Invitation code"
        characters="alphanumeric"
        defaultValue="K7M2"
        boxLabel={(index, length) => `Character ${index} of ${length}`}
      />
      <InputOTP mask label="PIN of the locker" length={4} defaultValue="2580" />
    </>
  );
}
