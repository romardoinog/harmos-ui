import { AspectRatio } from "@romardoinog/harmos-ui";

const RATIOS = [
  { label: "1 to 1", ratio: 1 },
  { label: "4 to 3", ratio: 4 / 3 },
  { label: "3 to 4", ratio: 3 / 4 },
] as const;

export default function Ratios() {
  return (
    <div className="grid w-full max-w-lg grid-cols-3 items-start gap-4">
      {RATIOS.map(({ label, ratio }) => (
        <figure key={label}>
          <AspectRatio ratio={ratio} className="rounded-xl border border-line">
            <img src="/images/sea.svg" alt="The sea" />
          </AspectRatio>
          <figcaption className="mt-2 text-sm text-muted">{label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
