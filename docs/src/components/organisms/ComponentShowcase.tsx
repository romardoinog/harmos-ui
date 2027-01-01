import { useRef, useState } from "react";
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
import ShowcaseCalendarTile from "../molecules/ShowcaseCalendarTile";
import ShowcasePeopleTile from "../molecules/ShowcasePeopleTile";
import ShowcaseRatingTile from "../molecules/ShowcaseRatingTile";
import ShowcaseStorageTile from "../molecules/ShowcaseStorageTile";

interface Member {
  id: number;
  /** The full name, or the address that the invite card sent. */
  name: string;
  role: string;
  status: "Active" | "Invited";
}

const SEAT_COUNT = 5;
const COLUMN = "flex min-w-0 flex-col gap-5 sm:w-70 sm:shrink-0";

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

const PAUSES = [
  { label: "1 hour", state: "Paused for 1 hour" },
  { label: "Today", state: "Paused for today" },
  { label: "Always", state: "Paused until you resume" },
] as const;

type Pause = (typeof PAUSES)[number];

interface PauseControlsProps {
  /** The picked pause, or null while notifications are on. */
  pause: Pause | null;
  onChange: (pause: Pause | null) => void;
}

function PauseControls({ pause, onChange }: PauseControlsProps) {
  const groupRef = useRef<HTMLDivElement>(null);

  const resume = () => {
    onChange(null);
    // The Resume button leaves the page, so the keyboard focus moves to the pause buttons.
    groupRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-2">
      <ButtonGroup ref={groupRef} tabIndex={-1} aria-label="Pause">
        {PAUSES.map((item) => (
          <Button
            key={item.label}
            variant={item === pause ? "contained" : "outlined"}
            aria-pressed={item === pause}
            onClick={() => onChange(item)}
            // The three buttons stand in one row, and a narrow column has no room for the full padding.
            className="@max-[18rem]:px-1.5"
          >
            {item.label}
          </Button>
        ))}
      </ButtonGroup>
      <div className="flex min-h-10 items-center justify-between gap-3 text-sm">
        <p role="status" className="text-muted">
          {pause == null ? "Notifications are on" : pause.state}
        </p>
        {pause == null ? null : <Button onClick={resume}>Resume</Button>}
      </div>
    </div>
  );
}

interface Settings {
  hasSummary: boolean;
  hasSound: boolean;
  volume: number;
  pause: Pause | null;
}

const FIRST_SETTINGS: Settings = {
  hasSummary: true,
  hasSound: false,
  volume: 40,
  pause: null,
};

function SettingsColumn() {
  const [settings, setSettings] = useState(FIRST_SETTINGS);
  const { hasSummary, hasSound, volume, pause } = settings;

  const change = (changed: Partial<Settings>) =>
    setSettings({ ...settings, ...changed });

  return (
    // `@container` lets the pause buttons follow the width of this column, which is narrow just above `xl` too.
    <div className="@container">
      <Card>
        <CardHeader title="Notifications" />
        <CardContent className="flex flex-col gap-4">
          <FormControlLabel
            label="Email me a summary"
            control={
              <Switch
                checked={hasSummary}
                onChange={(_, checked) => change({ hasSummary: checked })}
              />
            }
          />
          <FormControlLabel
            label="Play a sound"
            control={
              <Switch
                checked={hasSound}
                onChange={(_, checked) => change({ hasSound: checked })}
              />
            }
          />
          <Slider
            aria-label="Volume"
            disabled={!hasSound}
            value={volume}
            onChange={(_, value) => change({ volume: value })}
          />
          <PauseControls
            pause={pause}
            onChange={(next) => change({ pause: next })}
          />
        </CardContent>
      </Card>
      {/* A screen reader announces text that enters a status element which is already on the page. */}
      <div role="status">
        {/* Each change makes a new object, so the first object means that nothing changed. */}
        {settings === FIRST_SETTINGS ? null : (
          <Alert severity="success" role="presentation" className="mt-5">
            Your changes are saved.
          </Alert>
        )}
      </div>
    </div>
  );
}

/** Running components on the home page, in a bento with faded edges from `sm`. */
export default function ComponentShowcase() {
  const [members, setMembers] = useState(TEAM);
  const addMember = (email: string, role: string) => {
    const id = members.length + 1;
    setMembers([...members, { id, name: email, role, status: "Invited" }]);
  };

  return (
    // `isolate` keeps the glow, which has a negative layer, in front of the page background.
    <section aria-label="Components in use" className="relative isolate">
      {/* A glow in the accent colour lifts the cards. A dark shadow is almost invisible in dark mode. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-12 -z-10 rounded-full bg-accent/25 blur-3xl"
      />
      {/* From `sm`, the mask fades the top, the bottom and the end of the grid, so no edge of a card forms a box. The invite, team, notifications and calendar tiles must never stand in a faded zone, where they are hard to read. The minimum height is the first height of the grid, so a shorter tab of the team card moves nothing. */}
      <div className="sm:-me-6 sm:min-h-220 sm:overflow-hidden sm:mask-t-from-[calc(100%-2.5rem)] sm:mask-b-from-[calc(100%-3rem)] sm:mask-r-from-[calc(100%-2rem)] min-[90rem]:-me-16 min-[90rem]:mask-r-from-[calc(100%-4rem)] 2xl:-me-28">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start lg:max-xl:justify-center">
          {/* The negative margin puts the first tile above the grid box, so the mask cuts it. The bottom padding is as high as the bottom fade, so the calendar stays above it. */}
          <div className={`${COLUMN} sm:-mt-8 sm:pb-12`}>
            <ShowcaseStorageTile className="max-sm:hidden" />
            <InviteCard
              seatsLeft={SEAT_COUNT - members.length}
              onInvite={addMember}
            />
            <ShowcaseCalendarTile className="max-sm:hidden" />
          </div>
          {/* The margin puts the first card of this column below the faded zone. */}
          <div className={`${COLUMN} sm:mt-10`}>
            <TeamCard members={members} />
            <SettingsColumn />
            <ShowcasePeopleTile className="max-sm:hidden" />
          </div>
          {/* This column runs past the end edge, and the mask fades it. */}
          <div className={`${COLUMN} max-sm:hidden sm:mt-32`}>
            <ShowcaseRatingTile />
          </div>
        </div>
      </div>
    </section>
  );
}
