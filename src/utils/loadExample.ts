import { type ComponentType } from "react";

import { loadExampleCode } from "./loadExampleCode";

const components = import.meta.glob<ComponentType>(
  // The tests of the examples do not belong in the built site.
  ["../examples/**/*.tsx", "!../examples/**/*.test.tsx"],
  { import: "default" },
);

/** An example: the component that runs, and the text of its file. */
interface LoadedExample {
  Component: ComponentType;
  code: string;
}

const cache = new Map<string, Promise<LoadedExample>>();

async function load(folder: string, file: string): Promise<LoadedExample> {
  const path = getPath(folder, file);
  const loadComponent = components[path];
  if (loadComponent == null) throw new Error(`There is no example at ${path}`);
  try {
    const [Component, code] = await Promise.all([
      loadComponent(),
      loadExampleCode(folder, file),
    ]);
    return { Component, code };
  } catch (error) {
    // Without this, each later call would get the same failed promise.
    cache.delete(path);
    throw error;
  }
}

function getPath(folder: string, file: string): string {
  return `../examples/${folder}/${file}.tsx`;
}

/**
 * Loads an example. It returns the same promise for the same file until the load fails, and the
 * next call after a failure loads again. Keep the promise in state, and do not call this function
 * on each render: `use` renders again after a failure, so the calls would load without an end.
 */
export function loadExample(folder: string, file: string) {
  const path = getPath(folder, file);
  const example = cache.get(path) ?? load(folder, file);
  cache.set(path, example);
  return example;
}
