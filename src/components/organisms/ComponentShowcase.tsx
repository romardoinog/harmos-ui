import { useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardHeader,
  Chip,
  FormControlLabel,
  LinearProgress,
  Slider,
  Switch,
  Tab,
  TabPanel,
  Tabs,
} from "@romardoinog/harmos-ui";

import InviteCard from "../../examples/home/InviteCard";

interface Member {
  id: number;
  /** The full name, or the address that the invite card sent. */
  name: string;
  role: string;
  status: "Active" | "Invited";
}

const SEAT_COUNT = 5;

const TEAM: ReadonlyArray<Member> = [
  { id: 1, name: "Ana Reyes", role: "Editor", status: "Active" },
  { id: 2, name: "Ben Cruz", role: "Viewer", status: "Invited" },
  { id: 3, name: "Carla Santos", role: "Admin", status: "Active" },
];

function TeamCard({ members }: { members: ReadonlyArray<Member> }) {
  const [tab, setTab] = useState("members");
  return (
    <Card>
      <CardHeader
        title="Team"
        subheader={`${members.length} of ${SEAT_COUNT} seats`}
      />
      <CardContent>
        <Tabs
          aria-label="Team"
          value={tab}
          onChange={(_, value) => setTab(String(value))}
          tabs={
            <>
              <Tab value="members" label="Members" />
              <Tab value="usage" label="Usage" />
            </>
          }
        >
          <TabPanel value="members" className="flex flex-col gap-4 pt-4">
            {members.map(({ id, name, role, status }) => (
              <div key={id} className="flex items-center gap-3">
                <Avatar>{name.charAt(0).toUpperCase()}</Avatar>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{name}</p>
                  <p className="text-muted">{role}</p>
                </div>
                <Chip
                  label={status}
                  size="small"
                  color={status === "Active" ? "success" : "warning"}
                />
              </div>
            ))}
          </TabPanel>
          <TabPanel value="usage" className="flex flex-col gap-4 pt-4 text-sm">
            <p>12 of 20 GB used</p>
            <LinearProgress aria-label="Storage" value={60} />
          </TabPanel>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function SettingsCard() {
  const [volume, setVolume] = useState(40);
  return (
    <Card>
      <CardHeader title="Notifications" />
      <CardContent className="flex flex-col gap-4">
        <FormControlLabel
          label="Email me a summary"
          control={<Switch defaultChecked />}
        />
        <FormControlLabel label="Play a sound" control={<Switch />} />
        <Slider
          aria-label="Volume"
          value={volume}
          onChange={(_, value) => {
            if (typeof value === "number") setVolume(value);
          }}
        />
        <ButtonGroup aria-label="Pause">
          <Button variant="outlined">1 hour</Button>
          <Button variant="outlined">Today</Button>
          <Button variant="outlined">Always</Button>
        </ButtonGroup>
      </CardContent>
    </Card>
  );
}

/** Running components on the home page. */
export default function ComponentShowcase() {
  const [members, setMembers] = useState(TEAM);

  const addMember = (email: string, role: string) => {
    const id = members.length + 1;
    setMembers([...members, { id, name: email, role, status: "Invited" }]);
  };

  return (
    <section
      aria-label="Components in use"
      className="grid items-start gap-5 rounded-5xl border border-line bg-panel p-4 sm:p-8 lg:grid-cols-3"
    >
      <InviteCard
        seatsLeft={SEAT_COUNT - members.length}
        onInvite={addMember}
      />
      <TeamCard members={members} />
      <div className="flex flex-col gap-5">
        <Alert severity="success">Your changes are saved.</Alert>
        <SettingsCard />
      </div>
    </section>
  );
}
