import { useId } from "react";
import { Label } from "@romardoinog/harmos-ui";

export default function OwnControl() {
  const id = useId();
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Label htmlFor={id} required>
        Photo of the receipt
      </Label>
      <input
        id={id}
        type="file"
        accept="image/*"
        required
        // The corner of the field minus the 7px of padding and border, so both curves run parallel.
        className="w-full min-w-0 rounded-2xl border border-field bg-card p-1.5 text-sm file:me-3 file:rounded-[calc(var(--radius-2xl)-0.4375rem*var(--corner-scale,1))] file:bg-ink/6 file:px-3 file:py-1.5 file:font-medium"
      />
    </div>
  );
}
