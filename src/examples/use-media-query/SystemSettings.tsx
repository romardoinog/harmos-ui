import { Chip, useMediaQuery } from "@romardoinog/harmos-ui";

export default function SystemSettings() {
  const isDark = useMediaQuery("(prefers-color-scheme: dark)");
  const hasLessMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  return (
    <>
      <Chip label={isDark ? "Dark mode" : "Light mode"} />
      <Chip label={hasLessMotion ? "Less motion" : "Full motion"} />
    </>
  );
}
