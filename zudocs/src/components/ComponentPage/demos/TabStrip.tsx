import { useState } from "react";
import { TabStrip } from "@zuccadev-labs/zuix-zout";

export default function TabStripDemo() {
  const [tab, setTab] = useState("a");
  return (
    <TabStrip
      tabs={[
        { id: "a", title: "main.ts" },
        { id: "b", title: "README.md" },
      ]}
      activeId={tab}
      onSelect={setTab}
      onClose={() => {}}
      onAdd={() => {}}
    />
  );
}
