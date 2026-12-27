import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Typography,
} from "@romardoinog/harmos-ui";

export default function Parts() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader title="Order 1042" subheader="Ordered on 3 March" />
      <CardContent>
        <Typography variant="body2">
          Two notebooks and one box of pencils. The parcel arrives on Friday.
        </Typography>
      </CardContent>
      <CardActions>
        <Button variant="contained">Follow the parcel</Button>
        <Button color="secondary">Get help</Button>
      </CardActions>
    </Card>
  );
}
