/** The key in `localStorage` that holds the colour mode a person chose. */
export const MODE_STORAGE_KEY = "harmos-ui-mode";

/**
 * The script in the head of every page. It runs before the first paint, so a saved dark mode
 * never flashes light.
 */
export const MODE_SCRIPT = `try {
  const mode = localStorage.getItem(${JSON.stringify(MODE_STORAGE_KEY)});
  if (mode != null) document.documentElement.dataset.theme = mode;
} catch {
  // A browser can deny storage. The page then follows the system colour mode.
}`;
