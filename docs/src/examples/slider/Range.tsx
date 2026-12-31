import { Slider } from "@romardoinog/harmos-ui";

const THUMBS = ["Lowest price", "Highest price"] as const;

export default function Range() {
  return (
    <Slider
      label="Price"
      showValue
      defaultValue={[500, 1500]}
      min={0}
      max={2000}
      step={50}
      minStepsBetweenValues={2}
      locale="en-PH"
      format={{
        style: "currency",
        currency: "PHP",
        maximumFractionDigits: 0,
      }}
      getAriaLabel={(index) => THUMBS[index] ?? "Price"}
      className="max-w-sm"
    />
  );
}
