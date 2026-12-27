import { createTheme } from "@romardoinog/harmos-ui";

declare module "@romardoinog/harmos-ui/Button" {
  interface ButtonVariantOverrides {
    dashed: true;
  }
}

declare module "@romardoinog/harmos-ui/types" {
  interface ColorOverrides {
    brand: true;
  }
}

/** The theme of the site. It adds the `dashed` button of the guides. */
export const SITE_THEME = createTheme({
  components: {
    Button: {
      variants: [
        {
          props: { variant: "dashed" },
          classes: {
            root: "border-dashed border-(--tone-text)/60 text-(--tone-text) hover:bg-(--tone-text)/6",
          },
        },
      ],
    },
  },
});

/** The code of a theme, as the home page shows it. */
export const THEME_CODE = `const theme = createTheme({
  components: {
    Button: { defaultProps: { variant: "contained" } },
  },
});`;

/** The CSS for straight corners, as the home page shows it. */
export const THEME_CSS = `:root {
  --corner-scale: 0;
}`;
