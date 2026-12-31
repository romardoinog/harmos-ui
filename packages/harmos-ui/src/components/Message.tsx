import {
  Children,
  type ComponentProps,
  createContext,
  isValidElement,
  type ReactNode,
  useContext,
} from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

/** True for each message of a `MessageGroup` that is not the last one. */
const HiddenAvatarContext = createContext(false);

const styles = createStyles({
  slots: {
    // The fixed rows keep the avatar beside the end of the content, and not beside the footer.
    root: "grid w-full min-w-0",
    avatar: "row-start-2 self-end",
    header: "row-start-1 mb-1 min-w-0 text-xs text-muted wrap-anywhere",
    content: "row-start-2 flex min-w-0 flex-col gap-2 text-sm wrap-anywhere",
    footer: "row-start-3 mt-1 min-w-0 text-xs text-muted wrap-anywhere",
  },
  variants: {
    align: {
      start: {
        root: "grid-cols-[auto_minmax(0,1fr)]",
        avatar: "col-start-1 me-2.5",
        header: "col-start-2 justify-self-start",
        content: "col-start-2 items-start",
        footer: "col-start-2 justify-self-start",
      },
      end: {
        root: "grid-cols-[minmax(0,1fr)_auto]",
        avatar: "col-start-2 ms-2.5",
        header: "col-start-1 justify-self-end",
        content: "col-start-1 items-end",
        footer: "col-start-1 justify-self-end",
      },
    },
    isAvatarHidden: { true: { avatar: "invisible" } },
  },
});

/** The props of `Message`. */
export interface MessageProps
  extends Styled<
    ComponentProps<"div">,
    "root" | "avatar" | "header" | "content" | "footer"
  > {
  /** The side of the chat: `end` for the messages of the person who reads. */
  align?: "start" | "end";
  /**
   * Shown beside the content, for example an `Avatar`. In a `MessageGroup`, only the last message
   * shows it.
   */
  avatar?: ReactNode;
  /** Shown above the content, for example the name of the person. */
  header?: ReactNode;
  /** Shown below the content, for example the time. */
  footer?: ReactNode;
}

/** One row of a chat: an avatar, and the content beside it, for example a `Bubble`. */
export default function Message(inProps: MessageProps) {
  const {
    align = "start",
    avatar = null,
    header = null,
    footer = null,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Message", inProps);
  const isAvatarHidden = useContext(HiddenAvatarContext);
  const slot = useSlotClasses(
    "Message",
    styles,
    { className, classes },
    { align, isAvatarHidden },
  );
  return (
    <div {...props} className={slot.root}>
      {avatar == null ? null : (
        <div aria-hidden={isAvatarHidden || undefined} className={slot.avatar}>
          {avatar}
        </div>
      )}
      {header == null ? null : <div className={slot.header}>{header}</div>}
      <div className={slot.content}>{children}</div>
      {footer == null ? null : <div className={slot.footer}>{footer}</div>}
    </div>
  );
}

const groupStyles = createStyles({
  slots: { root: "flex w-full min-w-0 flex-col gap-1" },
});

/** The props of `MessageGroup`. */
export type MessageGroupProps = Styled<ComponentProps<"div">, "root">;

/** Messages of one person. Only the last one shows its avatar, and the others keep its room. */
export function MessageGroup(inProps: MessageGroupProps) {
  const { children, className, classes, ...props } = useThemeProps(
    "MessageGroup",
    inProps,
  );
  const slot = useSlotClasses(
    "MessageGroup",
    groupStyles,
    { className, classes },
    {},
  );
  const messages = Children.toArray(children);
  // The last one gets a provider too. Without it, React would mount it anew once another
  // message comes after it.
  return (
    <div {...props} className={slot.root}>
      {messages.map((message, index) => (
        <HiddenAvatarContext
          key={isValidElement(message) ? message.key : index}
          value={index < messages.length - 1}
        >
          {message}
        </HiddenAvatarContext>
      ))}
    </div>
  );
}
