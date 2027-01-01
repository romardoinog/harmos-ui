import {
  Avatar,
  AvatarGroup,
  Card,
  CardContent,
  CardHeader,
} from "@romardoinog/harmos-ui";

/** The people tile of the showcase. It holds no focusable element, because the mask can fade it. */
export default function ShowcasePeopleTile({
  className,
}: {
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader title="Online now" subheader="4 people" />
      <CardContent>
        <AvatarGroup>
          <Avatar color="success">AR</Avatar>
          <Avatar color="primary">BC</Avatar>
          <Avatar color="warning">CS</Avatar>
          <Avatar color="error">DL</Avatar>
        </AvatarGroup>
      </CardContent>
    </Card>
  );
}
