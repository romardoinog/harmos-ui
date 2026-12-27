import { NoSsr, Paper, Skeleton } from "@romardoinog/harmos-ui";

export default function WithFallback() {
  return (
    <NoSsr fallback={<Skeleton variant="rounded" width={240} height={56} />}>
      {() => (
        <Paper className="flex h-14 w-60 items-center rounded-2xl px-4 text-sm">
          Your time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone}
        </Paper>
      )}
    </NoSsr>
  );
}
