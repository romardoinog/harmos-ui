import { useState } from "react";
import {
  Avatar,
  Card,
  CardHeader,
  CardMedia,
  FormControlLabel,
  Skeleton,
  Switch,
} from "@romardoinog/harmos-ui";

export default function LoadingCard() {
  const [isLoading, setIsLoading] = useState(true);
  return (
    <>
      <FormControlLabel
        label="Loading"
        control={
          <Switch
            checked={isLoading}
            onChange={(_, checked) => setIsLoading(checked)}
          />
        }
      />
      <Card aria-busy={isLoading} className="w-full max-w-xs">
        {isLoading ? (
          <>
            <Skeleton variant="rectangular" height={160} />
            <CardHeader
              avatar={<Skeleton variant="circular" width={40} height={40} />}
              title={<Skeleton width={120} />}
              subheader={<Skeleton width={80} />}
            />
          </>
        ) : (
          <>
            <CardMedia src="/images/sea.svg" alt="The sea" className="h-40" />
            <CardHeader
              avatar={<Avatar>BR</Avatar>}
              title="A day at the sea"
              subheader="Ben Reyes"
            />
          </>
        )}
      </Card>
    </>
  );
}
