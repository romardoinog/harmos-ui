import { Step, Stepper } from "@romardoinog/harmos-ui";

export default function States() {
  return (
    <Stepper activeStep={2} orientation="vertical">
      <Step label="Your name" />
      <Step label="Your address" optional="The postcode is missing" error />
      <Step label="Your photo" optional="Optional" />
      <Step label="Check and send" />
    </Stepper>
  );
}
