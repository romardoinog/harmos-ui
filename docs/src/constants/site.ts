/** The repository on GitHub that holds both packages and this site. */
export const REPOSITORY = {
  name: "harmos-ui",
  href: "https://github.com/romardoinog/harmos-ui",
} as const;

/** The author of HARMOS UI, as the footer names the person. */
export const AUTHOR = "Romar George Doinog";

/** The LinkedIn profile of the author. */
export const LINKEDIN = "https://www.linkedin.com/in/romar-doinog/";

/** The short line under the name of the brand. */
export const TAGLINE = "Less clutter, more control";

/**
 * The year beside the copyright sign: the year of the build. The Vite configs set it, so the
 * prerendered page and the browser show the same year.
 */
export const COPYRIGHT_YEAR: number = __BUILD_YEAR__;
