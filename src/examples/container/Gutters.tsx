import { Container } from "@romardoinog/harmos-ui";

export default function Gutters() {
  return (
    <>
      <Container maxWidth="xs" className="bg-panel py-4">
        With room at the sides
      </Container>
      <Container maxWidth="xs" disableGutters className="bg-panel py-4">
        Without room at the sides
      </Container>
    </>
  );
}
