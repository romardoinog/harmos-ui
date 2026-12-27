import { Slider } from "@romardoinog/harmos-ui";

export default function Basic() {
  return (
    <>
      <Slider label="Volume" showValue defaultValue={40} className="max-w-sm" />
      <Slider
        label="Brightness"
        showValue
        disabled
        defaultValue={70}
        className="max-w-sm"
      />
    </>
  );
}
