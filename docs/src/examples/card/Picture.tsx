import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Typography,
} from "@romardoinog/harmos-ui";

export default function Picture() {
  return (
    <Card className="w-full max-w-sm">
      <CardMedia
        src="/images/hill.svg"
        alt="A blue hill below the sun"
        className="h-52"
      />
      <CardContent>
        <Typography variant="h6" render={<h4 />} gutterBottom>
          The long way up
        </Typography>
        <Typography variant="body2" color="muted">
          A walk of three hours, with a view of the valley at the end.
        </Typography>
      </CardContent>
      <CardActions>
        <Button variant="outlined">Read more</Button>
        <Button>Share</Button>
      </CardActions>
    </Card>
  );
}
