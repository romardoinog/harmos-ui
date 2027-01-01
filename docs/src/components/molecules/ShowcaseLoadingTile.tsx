import { Card, CardContent, Skeleton } from "@romardoinog/harmos-ui";

/** The loading tile of the showcase. It holds no focusable element, because the mask can fade it. */
export default function ShowcaseLoadingTile() {
  return (
    // `Skeleton` hides itself from a screen reader and has no name, so the card has nothing to read.
    <Card aria-hidden="true">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Skeleton
            variant="circular"
            width={40}
            height={40}
            className="shrink-0"
          />
          <div className="min-w-0 flex-1">
            <Skeleton />
            <Skeleton width="60%" />
          </div>
        </div>
        <Skeleton variant="rounded" height={64} />
      </CardContent>
    </Card>
  );
}
