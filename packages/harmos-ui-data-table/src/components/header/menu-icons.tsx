import { createIcon } from "../toolbar/icons";

/** An arrow that points up. */
export const SortIcon = createIcon(
  "M12 3.5a1.25 1.25 0 0 1 .9.38l5.5 5.75a1.25 1.25 0 0 1-1.8 1.74l-3.35-3.5V19.5a1.25 1.25 0 1 1-2.5 0V7.87l-3.35 3.5a1.25 1.25 0 0 1-1.8-1.74l5.5-5.75a1.25 1.25 0 0 1 .9-.38z",
);

/** One arrow head up and one down. */
export const UnsortIcon = createIcon(
  "M12 3l5.5 6.75h-11L12 3zm0 18l-5.5-6.75h11L12 21z",
);

/** An arrow to a line at its start. */
export const PinIcon = createIcon(
  "M4.25 4A1.25 1.25 0 0 1 5.5 5.25v13.5a1.25 1.25 0 0 1-2.5 0V5.25A1.25 1.25 0 0 1 4.25 4zM8.36 11.1l5-4.75a1.25 1.25 0 0 1 1.72 1.8l-2.75 2.6h7.42a1.25 1.25 0 1 1 0 2.5h-7.42l2.75 2.6a1.25 1.25 0 0 1-1.72 1.8l-5-4.75a1.25 1.25 0 0 1 0-1.8z",
);

/** A pin with a line through it. */
export const UnpinIcon = createIcon(
  "M8 3h8a1.25 1.25 0 0 1 0 2.5h-.5v4.6l2.9 2.9a1.2 1.2 0 0 1-.85 2.05h-4.3v5.2a1.25 1.25 0 0 1-2.5 0v-5.2h-4.3A1.2 1.2 0 0 1 5.6 13l2.9-2.9V5.5H8A1.25 1.25 0 0 1 8 3zM4.7 3.3l16 16-1.4 1.4-16-16z",
  "evenodd",
);

/** The sign of a sum. */
export const AggregationIcon = createIcon(
  "M6.4 3.5h11.1a1.25 1.25 0 0 1 1.25 1.25V7a1.25 1.25 0 0 1-2.5 0V6H9.2l4.6 5.17a1.25 1.25 0 0 1 0 1.66L9.2 18h7.05v-1a1.25 1.25 0 0 1 2.5 0v2.25a1.25 1.25 0 0 1-1.25 1.25H6.4a1.25 1.25 0 0 1-.93-2.08L11.2 12 5.47 5.58A1.25 1.25 0 0 1 6.4 3.5z",
);

/** One row with two rows that belong to it. */
export const GroupIcon = createIcon(
  "M4.5 4h15a1.5 1.5 0 0 1 0 3h-15a1.5 1.5 0 0 1 0-3zm5 6.5h10a1.5 1.5 0 0 1 0 3h-10a1.5 1.5 0 0 1 0-3zm0 6.5h10a1.5 1.5 0 0 1 0 3h-10a1.5 1.5 0 0 1 0-3z",
);

/** A pencil. */
export const EditIcon = createIcon(
  "M16.6 3.6a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L8.9 18.9l-4.4 1.7a.9.9 0 0 1-1.1-1.1l1.7-4.4L16.6 3.6z",
);

/** A bin. */
export const DeleteIcon = createIcon(
  "M9.5 3h5A1.5 1.5 0 0 1 16 4.5V5h3.25a1.25 1.25 0 0 1 0 2.5H4.75a1.25 1.25 0 0 1 0-2.5H8v-.5A1.5 1.5 0 0 1 9.5 3zM6 9h12l-.7 10.15A2 2 0 0 1 15.3 21H8.7a2 2 0 0 1-2-1.85L6 9z",
);

/** A double arrow between two lines. */
export const AutosizeIcon = createIcon(
  "M4.25 4A1.25 1.25 0 0 1 5.5 5.25v13.5a1.25 1.25 0 0 1-2.5 0V5.25A1.25 1.25 0 0 1 4.25 4zm15.5 0A1.25 1.25 0 0 1 21 5.25v13.5a1.25 1.25 0 0 1-2.5 0V5.25A1.25 1.25 0 0 1 19.75 4zM11 8v3h2V8l4 4-4 4v-3h-2v3l-4-4 4-4z",
);

/** An eye with a line through it. */
export const HideIcon = createIcon(
  "M12 5c5 0 8.6 3.9 10 7-1.4 3.1-5 7-10 7s-8.6-3.9-10-7c1.4-3.1 5-7 10-7zm0 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM4.7 3.3l16 16-1.4 1.4-16-16z",
  "evenodd",
);
