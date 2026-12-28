import { type ApiComponent } from "../types/api.types";

/** Returns a look of the component that differs from its default, for example `size: "small"`. */
function getSampleLook({ looks, props }: ApiComponent): string | null {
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
export function getThemeCode(component: ApiComponent): string {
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
