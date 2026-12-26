import { useState } from "react";
import { Chip } from "@zuccadev-labs/zuix-zui";

export default function ChipDemo() {
  const [mine, setMine] = useState(true);
  return (
    <Chip selected={mine} onClick={() => setMine(!mine)} icon="user" count={12}>
      Assigned to me
    </Chip>
  );
}
