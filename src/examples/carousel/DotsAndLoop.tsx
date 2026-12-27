import { Carousel, Paper, Typography } from "@romardoinog/harmos-ui";

const REVIEWS = [
  { name: "Ana Cruz", text: "The course was clear from the first day." },
  { name: "Ben Reyes", text: "I now cook for my family every Sunday." },
  { name: "Carla Santos", text: "The teacher had time for every question." },
] as const;

export default function DotsAndLoop() {
  return (
    <Carousel
      aria-label="Reviews of the cooking course"
      showDots
      loop
      className="max-w-md"
    >
      {REVIEWS.map(({ name, text }) => (
        <Paper key={name} variant="outlined" className="h-full p-6">
          <Typography>{text}</Typography>
          <Typography variant="body2" color="muted" className="mt-3">
            {name}
          </Typography>
        </Paper>
      ))}
    </Carousel>
  );
}
