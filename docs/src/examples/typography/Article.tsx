import { Typography } from "@romardoinog/harmos-ui";

export default function Article() {
  return (
    <article className="w-full max-w-prose">
      <Typography variant="overline" color="muted">
        Garden
      </Typography>
      <Typography variant="h4" gutterBottom>
        Herbs for a small balcony
      </Typography>
      <Typography variant="body2" gutterBottom>
        Basil, mint and thyme grow well in pots. They need sun for half of the
        day, and water when the soil is dry.
      </Typography>
      <Typography variant="caption" color="muted">
        3 minutes to read
      </Typography>
    </article>
  );
}
