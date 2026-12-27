import InlineCode from "./InlineCode";

/** Text where each part in backticks shows as code. The comments in the packages use them. */
export default function InlineText({ text }: { text: string }) {
  return text.split("`").map((part, index) => {
    // Every second part was between backticks.
    if (index % 2 === 0) return part;
    return <InlineCode key={index}>{part}</InlineCode>;
  });
}
