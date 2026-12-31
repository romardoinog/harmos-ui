import { Avatar, Button, Item, ItemGroup, Paper } from "@romardoinog/harmos-ui";

const PEOPLE = [
  { name: "Ana Cruz", role: "Editor", picture: "/images/hill.svg" },
  { name: "Ben Reyes", role: "Writer", picture: "/images/sea.svg" },
  { name: "Carla Santos", role: "Designer", picture: "/images/moon.svg" },
] as const;

export default function Members() {
  return (
    <Paper className="w-full max-w-md p-2">
      <ItemGroup divided aria-label="People you can invite">
        {PEOPLE.map(({ name, role, picture }) => (
          <Item
            key={name}
            image={<Avatar src={picture} alt="" />}
            title={name}
            description={role}
            actions={
              <Button
                size="small"
                variant="outlined"
                aria-label={`Invite ${name}`}
              >
                Invite
              </Button>
            }
          />
        ))}
      </ItemGroup>
    </Paper>
  );
}
