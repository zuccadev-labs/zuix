import { useState } from "react";
import { Switch } from "@zuccadev-labs/zuix-zui";

export default function SwitchDemo() {
  const [on, setOn] = useState(true);
  return (
    <Switch checked={on} onCheckedChange={setOn}>
      Automatic updates
    </Switch>
  );
}
