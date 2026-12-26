import { useState } from "react";
import { Button, CommandPalette } from "@zuccadev-labs/zuix-zui";

export default function CommandPaletteDemo() {
  const [palette, setPalette] = useState(false);
  return (
    <>
      <Button icon="command-line" onClick={() => setPalette(true)}>
        Open palette
      </Button>
      <CommandPalette
        open={palette}
        onOpenChange={setPalette}
        groups={[
          {
            heading: "Navigation",
            commands: [
              { id: "home", label: "Go to home", shortcut: "G H", onSelect: () => {} },
              { id: "settings", label: "Open settings", hint: "/settings", onSelect: () => {} },
            ],
          },
          { heading: "Actions", commands: [{ id: "new", label: "New project", keywords: ["create"], onSelect: () => {} }] },
        ]}
      />
    </>
  );
}
