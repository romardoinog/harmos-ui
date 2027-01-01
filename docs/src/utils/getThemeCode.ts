import { type ApiComponentCore } from "../types/api.types";

/** The looks of the components whose first look has a default that the API does not name. */
const SAMPLE_LOOKS: Readonly<Record<string, string>> = {
  DataTable: 'density: "compact"',
  InputOTP: 'characters: "alphanumeric"',
};

/** Returns a look of the component that differs from its default, for example `size: "small"`. */
function getSampleLook({
  name,
  looks,
  props,
}: ApiComponentCore): string | null {
  const sample = SAMPLE_LOOKS[name] ?? null;
  if (sample != null) return sample;
  // `variant` shows the idea best. `color` alone would not change much.
  const look =
    looks.find(({ name }) => name === "variant") ??
    looks.find(({ name }) => name !== "color") ??
    null;
  if (look == null) return null;
  const { defaultValue = null } =
    props.find(({ name }) => name === look.name) ?? {};
  const value = look.values.find((option) => option !== defaultValue) ?? null;
  return value == null ? null : `${look.name}: ${value}`;
}

/** Writes the `createTheme` call that changes a component, with its own parts and looks. */
export function getThemeCode(component: ApiComponentCore): string {
  const { name, themeName, parts } = component;
  const look = getSampleLook(component);
  const lines: Array<string> = [
    "const theme = createTheme({",
    "  components: {",
    `    ${themeName ?? name}: {`,
  ];
  if (look != null) lines.push(`      defaultProps: { ${look} },`);
  const [part = "root"] = parts;
  lines.push(`      classes: { ${part}: "shadow-sm" },`);
  if (look != null) {
    lines.push(
      `      variants: [{ props: { ${look} }, classes: { ${part}: "border-2" } }],`,
    );
  }
  lines.push("    },", "  },", "});");
  return lines.join("\n");
}
