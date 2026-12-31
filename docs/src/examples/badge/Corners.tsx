import { Avatar, Badge } from "@romardoinog/harmos-ui";

export default function Corners() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Badge badgeContent={1}>
        <Avatar variant="rounded">TR</Avatar>
      </Badge>
      <Badge
        badgeContent={2}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Avatar variant="rounded">BR</Avatar>
      </Badge>
      <Badge
        badgeContent={3}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <Avatar variant="rounded">BL</Avatar>
      </Badge>
      <Badge
        badgeContent={4}
        anchorOrigin={{ vertical: "top", horizontal: "left" }}
      >
        <Avatar variant="rounded">TL</Avatar>
      </Badge>
    </div>
  );
}
