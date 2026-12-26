import { useState } from "react";
import { ActionBar, Checkbox, IconButton } from "@zuccadev-labs/zuix-zui";

export default function ActionBarDemo() {
  const [picked, setPicked] = useState<string[]>(["a"]);
  return (
    <>
      {["a", "b", "c"].map((file) => (
        <Checkbox
          key={file}
          checked={picked.includes(file)}
          onCheckedChange={(on) => setPicked((list) => (on === true ? [...list, file] : list.filter((f) => f !== file)))}
        >
          {`File ${file.toUpperCase()}`}
        </Checkbox>
      ))}
      <ActionBar open={picked.length > 0} position="inline" count={`${picked.length} selected`} onClose={() => setPicked([])}>
        <IconButton icon="arrow-down-tray" label="Download" size="sm" />
        <IconButton icon="trash" label="Delete" size="sm" variant="danger" />
      </ActionBar>
    </>
  );
}
