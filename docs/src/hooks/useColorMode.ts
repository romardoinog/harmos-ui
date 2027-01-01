import { useSyncExternalStore } from "react";

import { MODE_STORAGE_KEY } from "../constants/colorMode";

type Mode = "light" | "dark";

const SYSTEM_DARK = "(prefers-color-scheme: dark)";

/**
 * The mode that the person chose with the switch, or null if the page follows the system.
 * It is `undefined` until the first read of the storage.
 */
let chosenMode: Mode | null | undefined;

const listeners = new Set<() => void>();

function getSavedMode(): Mode | null {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved == null) return null;
    return saved === "dark" ? "dark" : "light";
  } catch {
    // A browser can deny storage. The page then follows the system colour mode.
    return null;
  }
}

function subscribe(onChange: () => void) {
  // The system can change its mode while the page is open, and the colours follow it at once.
  const system = window.matchMedia(SYSTEM_DARK);
  system.addEventListener("change", onChange);
  listeners.add(onChange);
  return () => {
    system.removeEventListener("change", onChange);
    listeners.delete(onChange);
  };
}

function getIsDark(): boolean {
  if (chosenMode === undefined) chosenMode = getSavedMode();
  if (chosenMode != null) return chosenMode === "dark";
  return window.matchMedia(SYSTEM_DARK).matches;
}

/**
 * Sets the mode on the page with every transition off. A part with `transition-colors`,
 * such as an input or a button, would else fade to its new colour after the rest of the page.
 */
const applyMode = (mode: Mode) => {
  const root = document.documentElement;
  root.dataset.switching = "";
  root.dataset.theme = mode;
  // The read makes the browser apply the new colours now, while the transitions are off.
  getComputedStyle(root).getPropertyValue("color");
  requestAnimationFrame(() => root.removeAttribute("data-switching"));
};

/** The build renders each page without a browser, so the HTML file holds the light mode. */
function getIsDarkInBuild(): boolean {
  return false;
}

/**
 * Returns whether the page is dark, and a function that switches it. The colours are CSS
 * variables, so the switch sets an attribute of the page and no component renders for it.
 * If the browser denies storage, the choice lasts until a reload.
 * React reads the mode of the browser after it has taken over the HTML of the build, so both start equal.
 */
export default function useColorMode() {
  const isDark = useSyncExternalStore(subscribe, getIsDark, getIsDarkInBuild);
  const toggle = () => {
    const mode = isDark ? "light" : "dark";
    applyMode(mode);
    chosenMode = mode;
    for (const listener of listeners) listener();
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // A browser can deny storage. The variable above then keeps the choice until a reload.
    }
  };
  return { isDark, toggle };
}
