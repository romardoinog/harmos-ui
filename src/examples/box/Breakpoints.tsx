import { Box } from "@romardoinog/harmos-ui";

export default function Breakpoints() {
  return (
    <Box className="w-full rounded-2xl bg-panel p-4 text-center sm:w-1/2 sm:p-8 sm:text-start">
      Full width on a phone, half the width on a larger screen
    </Box>
  );
}
