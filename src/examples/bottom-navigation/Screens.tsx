import { useState } from "react";
import {
  BottomNavigation,
  BottomNavigationAction,
  Typography,
} from "@romardoinog/harmos-ui";

import { House, Search, User } from "lucide-react";

export default function Screens() {
  const [screen, setScreen] = useState("home");
  return (
    <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-line">
      <Typography align="center" className="py-16">
        You are on the screen "{screen}".
      </Typography>
      <BottomNavigation
        aria-label="Main screens"
        position="static"
        value={screen}
        onChange={setScreen}
      >
        <BottomNavigationAction value="home" label="Home" icon={<House />} />
        <BottomNavigationAction
          value="search"
          label="Search"
          icon={<Search />}
        />
        <BottomNavigationAction
          value="account"
          label="Account"
          icon={<User />}
        />
      </BottomNavigation>
    </div>
  );
}
