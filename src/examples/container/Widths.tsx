import { Container } from "@romardoinog/harmos-ui";

const WIDTHS = ["xs", "sm", "md"] as const;

export default function Widths() {
  return WIDTHS.map((width) => (
    <Container
      key={width}
      maxWidth={width}
      className="rounded-2xl bg-panel py-4 text-center"
    >
      {width}
    </Container>
  ));
}
