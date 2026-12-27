import { Avatar, AvatarGroup } from "@romardoinog/harmos-ui";

export default function Group() {
  return (
    <AvatarGroup max={4}>
      <Avatar src="/images/hill.svg" alt="Ana Cruz" />
      <Avatar color="success">BR</Avatar>
      <Avatar color="primary">CS</Avatar>
      <Avatar color="warning">DL</Avatar>
      <Avatar color="error">EM</Avatar>
      <Avatar>FT</Avatar>
    </AvatarGroup>
  );
}
