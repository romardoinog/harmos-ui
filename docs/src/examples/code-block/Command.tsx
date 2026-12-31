import { CodeBlock } from "@romardoinog/harmos-ui";

export default function Command() {
  return (
    <CodeBlock
      code="git switch --create new-page"
      codeLabel="Command that creates a branch"
      className="max-w-md"
    />
  );
}
