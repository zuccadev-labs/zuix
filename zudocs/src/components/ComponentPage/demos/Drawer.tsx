import { useState } from "react";
import { Button, Checkbox, Drawer } from "@zuccadev-labs/zuix-zui";

export default function DrawerDemo() {
  const [snap, setSnap] = useState(1);
  return (
    <>
      <Drawer trigger={<Button icon="funnel">Filters</Button>} title="Filters" side="right">
        <Checkbox defaultChecked>Only mine</Checkbox>
      </Drawer>
      <Drawer
        side="bottom"
        title="Comments"
        snapPoints={[0.4, 0.85]}
        snapPoint={snap}
        onSnapPointChange={setSnap}
        trigger={<Button>Bottom sheet with snap points</Button>}
      >
        <p>Drag the handle or use the arrow keys on it.</p>
      </Drawer>
    </>
  );
}
