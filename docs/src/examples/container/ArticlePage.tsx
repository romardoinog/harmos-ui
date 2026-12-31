import { Container, Typography } from "@romardoinog/harmos-ui";

export default function ArticlePage() {
  return (
    <Container
      maxWidth="xs"
      render={<article />}
      className="rounded-2xl bg-panel py-6"
    >
      <Typography variant="h5" render={<h4 />} gutterBottom>
        How to water a fern
      </Typography>
      <Typography gutterBottom>
        Put the pot in a bowl of water for ten minutes. The soil takes the water
        that it needs.
      </Typography>
      <Typography color="muted">Do this once a week.</Typography>
    </Container>
  );
}
