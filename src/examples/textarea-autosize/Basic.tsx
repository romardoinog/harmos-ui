import { TextareaAutosize } from "@romardoinog/harmos-ui";

export default function Basic() {
  return (
    <TextareaAutosize
      aria-label="Note"
      placeholder="Write more than three lines"
      className="w-full max-w-sm rounded-2xl border border-line bg-card p-4 text-ink"
    />
  );
}
