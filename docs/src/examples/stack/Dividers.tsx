import { Divider, Stack } from "@romardoinog/harmos-ui";

export default function Dividers() {
  return (
    <Stack direction="row" spacing={4}>
      <span>12 books</span>
      <Divider orientation="vertical" />
      <span>3 lent</span>
      <Divider orientation="vertical" />
      <span>1 late</span>
    </Stack>
  );
}
