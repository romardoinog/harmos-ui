import { Select } from "@romardoinog/harmos-ui";

const ROOMS = [
  { value: "kitchen", label: "Kitchen" },
  { value: "garden", label: "Garden" },
];

export default function Sizes() {
  return (
    <div className="flex w-full flex-wrap items-start gap-4">
      <Select
        size="small"
        label="Small"
        options={ROOMS}
        defaultValue="kitchen"
        className="max-w-48"
      />
      <Select
        size="medium"
        label="Medium"
        options={ROOMS}
        defaultValue="kitchen"
        className="max-w-48"
      />
      <Select
        size="large"
        label="Large"
        options={ROOMS}
        defaultValue="kitchen"
        className="max-w-48"
      />
    </div>
  );
}
