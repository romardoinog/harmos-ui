import {
  Card,
  CardContent,
  CardMedia,
  Typography,
} from "@romardoinog/harmos-ui";

export default function SideBySide() {
  return (
    <Card className="w-full max-w-md flex-row">
      <CardMedia
        src="/images/moon.svg"
        alt="The moon at night"
        className="w-24 shrink-0 sm:w-40"
      />
      <CardContent>
        <Typography variant="subtitle1">Songs for the night</Typography>
        <Typography variant="body2" color="muted">
          12 songs, 48 minutes
        </Typography>
      </CardContent>
    </Card>
  );
}
