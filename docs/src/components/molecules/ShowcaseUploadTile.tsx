import {
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
} from "@romardoinog/harmos-ui";

/** The upload tile of the showcase. It holds no focusable element, because the mask can fade it. */
export default function ShowcaseUploadTile() {
  return (
    <Card>
      <CardHeader title="Upload" subheader="3 of 4 files" />
      <CardContent className="flex items-center gap-3">
        <CircularProgress
          aria-label="Upload progress"
          variant="determinate"
          value={75}
        />
        <p className="text-sm font-medium">75%</p>
      </CardContent>
    </Card>
  );
}
