import { type AriaRole, type ComponentProps, type JSX } from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "./createStyles";
import { type ComponentName } from "./createTheme";
import { type Styled } from "./types";
import useSlotClasses from "./useSlotClasses";
import useThemeProps from "./useThemeProps";

/** The props of a component that `createPart` makes. */
export type PartProps<Tag extends keyof JSX.IntrinsicElements> = Styled<
  ComponentProps<Tag>,
  "root"
> & {
  /** Another element or component to render, for example `<section />`. */
  render?: useRender.RenderProp;
};

/**
 * Makes a component that is one element with classes and no props of its own, for example
 * `CardContent`. The theme can change it by its name, as every other component. An app can replace
 * the `role`.
 */
export default function createPart<Tag extends keyof JSX.IntrinsicElements>(
  component: ComponentName,
  tag: Tag,
  classNames: string,
  role?: AriaRole,
) {
  const styles = createStyles({ slots: { root: classNames } });
  return function Part(inProps: PartProps<Tag>) {
    const { className, classes, render, ...props }: PartProps<"div"> =
      useThemeProps<object>(component, inProps);
    const slot = useSlotClasses(component, styles, { className, classes }, {});
    // Another element keeps its own role, for example a `nav`.
    const ownRole = render == null ? role : undefined;
    return useRender({
      defaultTagName: tag,
      render,
      props: { role: ownRole, ...props, className: slot.root },
    });
  };
}
