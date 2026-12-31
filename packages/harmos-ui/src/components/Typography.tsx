import { type ComponentProps } from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { DISPLAY_HEADING, HEADING } from "../utils/classes";

const styles = createStyles({
  slots: { root: "" },
  variants: {
    // The headings are smaller on a phone.
    variant: {
      h1: {
        root: `text-4xl leading-tight ${DISPLAY_HEADING} tracking-tight sm:text-5xl`,
      },
      h2: {
        root: `text-3xl leading-tight ${DISPLAY_HEADING} tracking-tight sm:text-4xl`,
      },
      h3: { root: `text-2xl leading-snug ${HEADING} sm:text-3xl` },
      h4: { root: `text-xl leading-snug ${HEADING} sm:text-2xl` },
      h5: { root: `text-lg ${HEADING} sm:text-xl` },
      h6: { root: `text-base ${HEADING} sm:text-lg` },
      subtitle1: { root: "text-base font-(weight:--label-weight)" },
      subtitle2: { root: "text-sm font-(weight:--label-weight)" },
      body1: { root: "text-base" },
      body2: { root: "text-sm" },
      button: { root: "text-sm font-(weight:--label-weight)" },
      caption: { root: "text-xs" },
      overline: { root: "text-xs font-(weight:--label-weight) tracking-wide" },
    },
    tint: {
      muted: { root: "text-muted" },
      tone: { root: "text-(--tone-text)" },
    },
    align: {
      center: { root: "text-center" },
      right: { root: "text-end" },
      justify: { root: "text-justify" },
    },
    gutterBottom: { true: { root: "mb-3" } },
    noWrap: { true: { root: "truncate" } },
    isBlock: { true: { root: "block" } },
  },
});

const TAGS = {
  h1: "h1",
  h2: "h2",
  h3: "h3",
  h4: "h4",
  h5: "h5",
  h6: "h6",
  subtitle1: "p",
  subtitle2: "p",
  body1: "p",
  body2: "p",
  button: "span",
  caption: "span",
  overline: "span",
} as const;

/** The props of `Typography`. */
export interface TypographyProps extends Styled<ComponentProps<"p">, "root"> {
  variant?: keyof typeof TAGS;
  /** `muted` is the quiet text colour. Without a colour, the text takes the one around it. */
  color?: Color | "muted" | null;
  align?: "left" | "center" | "right" | "justify";
  /** Leaves room below the text. */
  gutterBottom?: boolean;
  /** Cuts the text at the end of the line, with an ellipsis. */
  noWrap?: boolean;
  /** The element to render, if it is not the one of the variant, for example `<h2 />`. */
  render?: useRender.RenderProp;
}

/** A text in one of the sizes of the theme. */
export default function Typography(inProps: TypographyProps) {
  const {
    variant = "body1",
    color = null,
    align = "left",
    gutterBottom = false,
    noWrap = false,
    render,
    className,
    classes,
    ...props
  } = useThemeProps("Typography", inProps);
  let tint: "muted" | "tone" | null = null;
  if (color === "muted") tint = "muted";
  else if (color != null) tint = "tone";
  // An inline `span` has no width of its own, so these three props have no effect on it.
  const needsBlock = align !== "left" || gutterBottom || noWrap;
  const isBlock = render == null && TAGS[variant] === "span" && needsBlock;
  const slot = useSlotClasses(
    "Typography",
    styles,
    { className, classes },
    { variant, color, tint, align, gutterBottom, noWrap, isBlock },
  );
  return useRender({
    defaultTagName: TAGS[variant],
    render,
    props: { ...props, className: slot.root },
  });
}
