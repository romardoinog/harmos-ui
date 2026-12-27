/** Leaves the browser time to start the download before its address goes away. */
const RELEASE_DELAY_MS = 10_000;

/** Saves a file in the browser. Without a name, the file gets the title of the page. */
export default function downloadFile(
  content: Blob,
  { fileName, extension }: { fileName?: string; extension: string },
): void {
  const baseName = fileName ?? document.title;
  const url = URL.createObjectURL(content);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${baseName === "" ? "table" : baseName}.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_DELAY_MS);
}
