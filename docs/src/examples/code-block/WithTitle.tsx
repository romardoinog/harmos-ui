import { CodeBlock } from "@romardoinog/harmos-ui";

const CODE = `export function getTotal(prices: Iterable<number>) {
  let total = 0;
  for (const price of prices) total += price;
  return total;
}`;

export default function WithTitle() {
  return <CodeBlock title="getTotal.ts" code={CODE} lineNumbers />;
}
