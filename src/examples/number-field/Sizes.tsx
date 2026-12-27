import { NumberField } from "@romardoinog/harmos-ui";

export default function Sizes() {
  return (
    <div className="flex w-full flex-wrap items-start gap-4">
      <NumberField
        size="small"
        label="Small"
        defaultValue={5}
        className="max-w-48"
      />
      <NumberField
        size="medium"
        label="Medium"
        defaultValue={5}
        className="max-w-48"
      />
      <NumberField
        size="large"
        label="Large"
        defaultValue={5}
        className="max-w-48"
      />
    </div>
  );
}
