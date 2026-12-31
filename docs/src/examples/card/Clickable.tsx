import {
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Typography,
} from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

export default function Clickable() {
  return (
    <Card className="w-full max-w-xs">
      <CardActionArea
        render={<Link to="/components/$slug" params={{ slug: "paper" }} />}
      >
        <CardMedia
          src="/images/sea.svg"
          alt="The sea in the evening"
          className="h-36"
        />
        <CardContent>
          <Typography variant="subtitle1">Paper</Typography>
          <Typography variant="body2" color="muted">
            Go to the page about the plain block.
          </Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
