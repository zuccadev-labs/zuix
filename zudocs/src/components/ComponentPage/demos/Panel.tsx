import { Button, Panel, StatTile } from "@zuccadev-labs/zuix-zui";

export default function PanelDemo() {
  return (
    <Panel
      title="Traffic"
      description="Last 7 days"
      actions={
        <Button size="sm" icon="arrow-down-tray">
          Export
        </Button>
      }
    >
      <StatTile variant="soft" label="Visits" value="48,120" />
    </Panel>
  );
}
