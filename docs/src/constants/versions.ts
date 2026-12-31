import { version as coreVersion } from "../../../packages/harmos-ui/package.json";
import { version as tableVersion } from "../../../packages/harmos-ui-data-table/package.json";

/** The version of each package that this build of the site documents, by the folder of the package. */
export const PACKAGE_VERSIONS = {
  "harmos-ui": coreVersion,
  "harmos-ui-data-table": tableVersion,
} as const satisfies Record<string, string>;
