import { useId } from "react";

import { type AttachmentProps } from "../components/Attachment";
import LinearProgress from "../components/LinearProgress";
import { PRESS_AREA } from "./classes";

import { ErrorIcon } from "./icons";

const PRESSABLE_TITLE = `max-w-full truncate ${PRESS_AREA}`;

function Title({
  title,
  href,
  onClick,
}: Pick<AttachmentProps, "title" | "href" | "onClick">) {
  if (href != null) {
    return (
      <a href={href} onClick={onClick ?? undefined} className={PRESSABLE_TITLE}>
        {title}
      </a>
    );
  }
  if (onClick == null) return <span className="truncate">{title}</span>;
  return (
    <button type="button" onClick={onClick} className={PRESSABLE_TITLE}>
      {title}
    </button>
  );
}

interface AttachmentTextProps
  extends Pick<
    AttachmentProps,
    | "title"
    | "description"
    | "state"
    | "errorLabel"
    | "progress"
    | "href"
    | "onClick"
  > {
  slot: Readonly<Record<"title" | "description" | "progress", string>>;
}

/** The title and the description of an `Attachment`, and the bar of its upload. */
export default function AttachmentText({
  title,
  description = null,
  state,
  errorLabel,
  progress = null,
  href,
  onClick,
  slot,
}: AttachmentTextProps) {
  const titleId = useId();
  return (
    <div className="w-full min-w-0 flex-1">
      <div className={slot.title}>
        {state === "error" ? (
          <>
            <ErrorIcon className="shrink-0 text-base text-stop" />
            <span className="sr-only">{errorLabel}</span>
          </>
        ) : null}
        <span id={titleId} className="flex min-w-0">
          <Title title={title} href={href} onClick={onClick} />
        </span>
      </div>
      {description == null ? null : (
        <div className={slot.description}>{description}</div>
      )}
      {state === "uploading" || state === "processing" ? (
        <LinearProgress
          aria-labelledby={titleId}
          value={state === "uploading" ? progress : null}
          className={slot.progress}
        />
      ) : null}
    </div>
  );
}
