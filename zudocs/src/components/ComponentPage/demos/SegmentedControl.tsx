import { useState } from "react";
import { SegmentedControl } from "@zuccadev-labs/zuix-zui";

export default function SegmentedControlDemo() {
  const [view, setView] = useState("list");
  return (
    <SegmentedControl
      label="View"
      value={view}
      onValueChange={setView}
      items={[
        { value: "list", label: "List", icon: "list-bullet" },
        { value: "grid", label: "Grid", icon: "squares-2x2" },
      ]}
    />
  );
}
