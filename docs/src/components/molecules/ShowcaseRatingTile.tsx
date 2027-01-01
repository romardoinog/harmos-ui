import {
  Card,
  CardContent,
  CardHeader,
  Chip,
  Rating,
} from "@romardoinog/harmos-ui";

const TRAITS = ["Fast", "Clear", "Helpful"] as const;

/** The reviews tile of the showcase. It holds no focusable element, because the mask can fade it. */
export default function ShowcaseRatingTile({
  className,
}: {
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader title="Reviews" subheader="128 ratings" />
      <CardContent className="flex flex-col gap-3">
        <Rating readOnly size="small" value={4.5} />
        <div className="flex flex-wrap gap-2">
          {TRAITS.map((trait) => (
            <Chip key={trait} label={trait} size="small" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
