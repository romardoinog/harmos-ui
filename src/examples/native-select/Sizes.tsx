import { NativeSelect } from "@romardoinog/harmos-ui";

const CUPS = [
  { value: "tea", label: "Tea" },
  { value: "coffee", label: "Coffee" },
];

export default function Sizes() {
  return (
    <div className="flex w-full flex-wrap items-start gap-4">
      <NativeSelect
        size="small"
        label="Small"
        options={CUPS}
        className="max-w-48"
      />
      <NativeSelect
        size="medium"
        label="Medium"
        options={CUPS}
        className="max-w-48"
      />
      <NativeSelect
        size="large"
        label="Large"
        options={CUPS}
        className="max-w-48"
      />
    </div>
  );
}
