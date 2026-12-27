import { CodeBlock } from "@romardoinog/harmos-ui";

const CODE = `export function getLateFee(daysLate: number) {
  const feePerDay = 5;
  const feePerDay = 10;
  if (daysLate <= 3) return 0;
  return daysLate * feePerDay;
}`;

export default function Changes() {
  return (
    <CodeBlock
      title="getLateFee.ts"
      code={CODE}
      startLine={12}
      lineNumbers
      removedLines={[13]}
      addedLines={[14]}
      highlightedLines={[15]}
    />
  );
}
