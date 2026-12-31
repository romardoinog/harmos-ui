import { Paper, Typography } from "@romardoinog/harmos-ui";

export default function LongText() {
  return (
    <Paper className="flex w-full max-w-xs flex-col gap-2 p-4">
      <Typography noWrap>
        This title is too long for the block, so the end of it is cut.
      </Typography>
      <Typography variant="body2" align="center">
        In the middle
      </Typography>
      <Typography variant="body2" align="right">
        On the right
      </Typography>
    </Paper>
  );
}
