import { TextField } from "@romardoinog/harmos-ui";

export default function Sizes() {
  return (
    <div className="flex w-full flex-wrap items-start gap-4">
      <TextField
        size="small"
        label="Small"
        defaultValue="Ana Cruz"
        className="max-w-52"
      />
      <TextField
        size="medium"
        label="Medium"
        defaultValue="Ana Cruz"
        className="max-w-52"
      />
      <TextField
        size="large"
        label="Large"
        defaultValue="Ana Cruz"
        className="max-w-52"
      />
    </div>
  );
}
