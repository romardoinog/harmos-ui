import { lazyRouteComponent } from "@tanstack/react-router";

/**
 * `GuideText`, loaded only by a page that shows it, because it brings a Markdown parser of 48 KB
 * (gzip). `loadPage` calls its `preload` for a page with a `guide`.
 */
const LazyGuideText = lazyRouteComponent(() => import("./GuideText"));

export default LazyGuideText;
