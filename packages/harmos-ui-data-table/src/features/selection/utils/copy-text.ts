import { type Table } from "../../../core/table";
import { writeClipboard } from "./clipboard";

/** Puts a text of the table on the clipboard and tells the app. */
export default async function copyText(
  { events, store }: Table,
  text: string,
): Promise<void> {
  // The browser allows this only during the key press or the click, so it comes first.
  const writing = writeClipboard(text);
  store.getProps().onClipboardCopy?.(text);
  events.publish("clipboardCopy", text);
  await writing;
}
