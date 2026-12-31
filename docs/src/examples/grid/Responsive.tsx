import { Card, CardContent, Grid, Typography } from "@romardoinog/harmos-ui";

const PLANTS = [
  { name: "Fern", place: "Shade, wet soil" },
  { name: "Cactus", place: "Full sun, dry soil" },
  { name: "Mint", place: "Half shade, wet soil" },
  { name: "Aloe", place: "Full sun, dry soil" },
] as const;

export default function Responsive() {
  return (
    <Grid container spacing={{ xs: 2, sm: 4 }} className="w-full">
      {PLANTS.map(({ name, place }) => (
        <Grid key={name} size={{ xs: 12, sm: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1">{name}</Typography>
              <Typography variant="body2" color="muted">
                {place}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
