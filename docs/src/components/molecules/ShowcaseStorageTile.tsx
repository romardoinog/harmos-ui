import {
  Card,
  CardContent,
  CardHeader,
  LinearProgress,
} from "@romardoinog/harmos-ui";

/** The storage tile of the showcase. It holds no focusable element, because the mask can fade it. */
export default function ShowcaseStorageTile({
  className,
}: {
  className?: string;
}) {
  return (
    <Card className={className}>
      {/* The numbers are the ones of the Usage tab of the team card. */}
      <CardHeader title="Storage" subheader="12 of 20 GB" />
      <CardContent>
        <LinearProgress aria-label="Storage in use" value={60} />
      </CardContent>
    </Card>
  );
}
