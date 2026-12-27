import { Carousel, Paper, Typography } from "@romardoinog/harmos-ui";

const BOOKS = [
  { title: "Emma", author: "Jane Austen" },
  { title: "Dracula", author: "Bram Stoker" },
  { title: "Noli Me Tángere", author: "José Rizal" },
  { title: "Jane Eyre", author: "Charlotte Brontë" },
  { title: "Walden", author: "Henry David Thoreau" },
] as const;

export default function SeveralInView() {
  return (
    <Carousel
      aria-label="New books"
      slidesPerView={{ xs: 1.2, sm: 2, lg: 3 }}
      spacing={3}
    >
      {BOOKS.map(({ title, author }) => (
        <Paper key={title} variant="outlined" className="h-full p-5">
          <Typography variant="subtitle1">{title}</Typography>
          <Typography variant="body2" color="muted">
            {author}
          </Typography>
        </Paper>
      ))}
    </Carousel>
  );
}
