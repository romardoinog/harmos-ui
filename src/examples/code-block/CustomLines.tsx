import { CodeBlock } from "@romardoinog/harmos-ui";

const CODE = `# The port of the server
PORT=3000

# Shows more messages while you work
LOG_LEVEL=debug`;

export default function CustomLines() {
  return (
    <CodeBlock
      title="settings.env"
      code={CODE}
      renderLine={(line) => (
        <span className={line.startsWith("#") ? "text-muted" : "font-medium"}>
          {line}
        </span>
      )}
    />
  );
}
