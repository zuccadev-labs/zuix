import { useState } from "react";
import { Button, Tour } from "@zuccadev-labs/zuix-zui";

export default function TourDemo() {
  const [touring, setTouring] = useState(false);
  return (
    <>
      <Button id="zd-tour-target" icon="sparkles" onClick={() => setTouring(true)}>
        Take the tour
      </Button>
      <Tour
        open={touring}
        onOpenChange={setTouring}
        steps={[
          { target: "#zd-tour-target", title: "Start here", content: "Every step points at the control it explains." },
          { title: "You are ready", content: "Escape or Skip close the tour at any step." },
        ]}
      />
    </>
  );
}
