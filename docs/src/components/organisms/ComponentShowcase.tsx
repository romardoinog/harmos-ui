import { useState } from "react";
import {
  Avatar,
  Card,
  CardContent,
  CardHeader,
  Chip,
  LinearProgress,
  Tab,
  TabPanel,
  Tabs,
} from "@romardoinog/harmos-ui";

import InviteCard from "../../examples/home/InviteCard";
import ShowcaseActivityTile from "../molecules/ShowcaseActivityTile";
import ShowcaseCalendarTile from "../molecules/ShowcaseCalendarTile";
import ShowcaseLoadingTile from "../molecules/ShowcaseLoadingTile";
import ShowcaseNotificationsTile from "../molecules/ShowcaseNotificationsTile";
import ShowcasePeopleTile from "../molecules/ShowcasePeopleTile";
import ShowcaseRatingTile from "../molecules/ShowcaseRatingTile";
import ShowcaseStorageTile from "../molecules/ShowcaseStorageTile";
import ShowcaseUploadTile from "../molecules/ShowcaseUploadTile";

interface Member {
  id: number;
  /** The full name, or the address that the invite card sent. */
  name: string;
  role: string;
  status: "Active" | "Invited";
}

const SEAT_COUNT = 5;
const COLUMN = "flex min-w-0 flex-col gap-5 sm:shrink-0";
/**
 * The window of the bento. The mask fades the top and the bottom from `sm`, and both sides from `md`.
 * While a mouse pointer is on an outer column, both side fades get narrower.
 * `styles.css` registers the fade width as a length, so the change is gradual.
 */
const WINDOW =
  "group/window @container sm:-mx-6 sm:overflow-hidden sm:mask-t-from-[calc(100%-2.5rem)] sm:mask-b-from-[calc(100%-3rem)] md:mask-l-from-[calc(100%-var(--showcase-fade))] md:mask-r-from-[calc(100%-var(--showcase-fade))] md:transition-[--showcase-fade] md:duration-300 md:motion-reduce:transition-none md:pointer-fine:has-[[data-edge]:hover]:[--showcase-fade:1rem]";
/**
 * The row of the four columns. It is centred and wider than the window, so it loses the same width on both sides.
 * While a mouse pointer is on an outer column, the row moves away from that side and shows a part of the column.
 * The move is at most 4rem, and two limits make it smaller. Half the window minus 20.5rem keeps the middle column of the other side out of its fade.
 * 33.875rem minus half the window is the width that the window cuts from each side of the row. A larger move would take the column away from the pointer.
 * The site is left to right, so the start column is at the left.
 */
const ROW =
  "flex flex-col gap-5 [--shift:clamp(0px,min(50cqw-20.5rem,33.875rem-50cqw),4rem)] sm:flex-row sm:items-start sm:justify-center md:transition-transform md:duration-300 md:ease-out md:motion-reduce:transition-none md:pointer-fine:group-has-[[data-edge=start]:hover]/window:translate-x-(--shift) md:pointer-fine:group-has-[[data-edge=end]:hover]/window:-translate-x-(--shift)";
/** The height of one member row with the gap above it, in rem. */
const MEMBER_ROW_HEIGHT = 3.5;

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
          <TabPanel value="usage">
            <div
              className="flex flex-col gap-4 pt-4 text-sm"
              // The panel is as high as the list of members, so a press on a tab moves nothing on the page.
              style={{ minHeight: `${members.length * MEMBER_ROW_HEIGHT}rem` }}
            >
              <p>12 of 20 GB used</p>
              <LinearProgress aria-label="Storage" value={60} />
            </div>
          </TabPanel>
        </Tabs>
      </CardContent>
    </Card>
  );
}

/** Running components on the home page, in a centred bento with faded edges: two columns from `sm`, and four columns with different widths from `md`. */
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
      {/* The mask fades the edges of the grid, so no edge of a card forms a box. The two outer columns hold static tiles only, because the window cuts them. The two middle columns hold every control and stay whole. */}
      <div className={WINDOW}>
        <div className={ROW}>
          {/* Below `md`, the window is too narrow for an outer column beside the two middle ones. An outer column is shorter than a middle one, so `md:self-center` puts it in the middle of the height. */}
          <div
            data-edge="start"
            className={`${COLUMN} max-md:hidden md:w-56 md:self-center`}
          >
            <ShowcaseStorageTile />
            <ShowcasePeopleTile />
            <ShowcaseActivityTile />
          </div>
          {/* The top margin starts the first card below the top fade. The bottom padding is as high as the bottom fade, so no control stands in it. */}
          <div className={`${COLUMN} sm:mt-10 sm:w-72 sm:pb-12`}>
            <InviteCard
              seatsLeft={SEAT_COUNT - members.length}
              onInvite={addMember}
            />
            <ShowcaseCalendarTile className="max-sm:hidden" />
          </div>
          {/* The larger top margin starts the two middle columns at different heights. */}
          <div className={`${COLUMN} sm:mt-20 sm:w-68 sm:pb-12`}>
            <TeamCard members={members} />
            <ShowcaseNotificationsTile />
          </div>
          <div
            data-edge="end"
            className={`${COLUMN} max-md:hidden md:w-60 md:self-center`}
          >
            <ShowcaseRatingTile />
            <ShowcaseUploadTile />
            <ShowcaseLoadingTile />
          </div>
        </div>
      </div>
    </section>
  );
}
