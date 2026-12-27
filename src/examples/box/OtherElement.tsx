import { Box, Typography } from "@romardoinog/harmos-ui";

export default function OtherElement() {
  return (
    <Box
      render={<section />}
      aria-label="Opening hours"
      className="w-full max-w-sm rounded-2xl bg-panel p-4"
    >
      <Typography variant="subtitle1">Opening hours</Typography>
      <Typography variant="body2" color="muted">
        Monday to Friday, 9:00 to 17:00
      </Typography>
    </Box>
  );
}
