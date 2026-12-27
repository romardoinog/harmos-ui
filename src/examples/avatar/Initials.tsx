import { Avatar } from "@romardoinog/harmos-ui";

import { Building2 } from "lucide-react";

export default function Initials() {
  return (
    <>
      <Avatar>AC</Avatar>
      <Avatar color="primary">BR</Avatar>
      <Avatar color="success">CS</Avatar>
      <Avatar color="warning">
        <Building2 size={20} />
      </Avatar>
      <Avatar />
    </>
  );
}
