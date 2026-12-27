import { NumberField } from "@romardoinog/harmos-ui";

export default function Formats() {
  return (
    <>
      <NumberField
        label="Price"
        defaultValue={1250}
        step={50}
        locale="en-PH"
        format={{ style: "currency", currency: "PHP" }}
        className="max-w-52"
      />
      <NumberField
        label="Discount"
        defaultValue={0.15}
        step={0.05}
        min={0}
        max={1}
        format={{ style: "percent" }}
        className="max-w-52"
      />
      <NumberField
        label="Weight"
        defaultValue={2.5}
        step={0.5}
        min={0}
        format={{ style: "unit", unit: "kilogram" }}
        className="max-w-52"
      />
    </>
  );
}
