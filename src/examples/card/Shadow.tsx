import { Card, CardHeader } from "@romardoinog/harmos-ui";

export default function Shadow() {
  return (
    <>
      <Card>
        <CardHeader title="Border" subheader="The default" />
      </Card>
      <Card variant="elevation">
        <CardHeader title="Light shadow" subheader="Strength 1" />
      </Card>
      <Card variant="elevation" elevation={4}>
        <CardHeader title="Strong shadow" subheader="Strength 4" />
      </Card>
    </>
  );
}
