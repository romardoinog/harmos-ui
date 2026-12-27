import { CircularProgress, Typography } from "@romardoinog/harmos-ui";

export default function CircleValue() {
  return (
    <>
      <CircularProgress
        variant="determinate"
        value={25}
        aria-label="First book"
      />
      <CircularProgress
        variant="determinate"
        value={100}
        color="success"
        aria-label="Second book"
      />
      <div className="relative inline-grid place-items-center">
        <CircularProgress
          variant="determinate"
          value={65}
          size={64}
          aria-label="Third book"
        />
        <Typography variant="caption" className="absolute" aria-hidden="true">
          65%
        </Typography>
      </div>
    </>
  );
}
