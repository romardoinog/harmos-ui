import { Box } from "@romardoinog/harmos-ui";

export default function Classes() {
  return (
    <>
      <Box className="rounded-2xl bg-panel p-4">A grey box</Box>
      <Box className="rounded-2xl border border-line p-4 text-muted">
        A box with a border
      </Box>
    </>
  );
}
