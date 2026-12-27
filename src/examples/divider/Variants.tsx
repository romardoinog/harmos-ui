import { Divider, Paper, Typography } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <Paper className="w-full max-w-sm">
      <Typography variant="body2" className="p-4">
        Your order has 3 books.
      </Typography>
      <Divider />
      <Typography variant="body2" className="p-4">
        The delivery takes 2 days.
      </Typography>
      <Divider variant="middle" />
      <Typography variant="body2" className="p-4">
        You can return a book for 30 days.
      </Typography>
    </Paper>
  );
}
