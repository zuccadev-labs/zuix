import { Tabs } from "@zuccadev-labs/zuix-zui";

export default function TabsDemo() {
  return (
    <Tabs
      label="Account sections"
      items={[
        { value: "overview", label: "Overview", content: <p>Overview content</p> },
        { value: "activity", label: "Activity", content: <p>Activity content</p> },
        { value: "settings", label: "Settings", icon: "cog", content: <p>Settings content</p> },
      ]}
    />
  );
}
