/** Turns a step of the Tailwind spacing scale into CSS: `4 → "calc(var(--spacing) * 4)"`, which is 16px. */
export default function toSpacing(step: number) {
  return `calc(var(--spacing) * ${step})`;
}
