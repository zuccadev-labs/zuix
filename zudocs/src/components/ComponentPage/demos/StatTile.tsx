import { StatTile } from "@zuccadev-labs/zuix-zui";
import { Grid } from "@zuccadev-labs/zuix-zout";

export default function StatTileDemo() {
  return (
    <Grid min={180} gap={3}>
      <StatTile label="Requests" value="18,240" hint="last 24 h" delta="+12%" deltaTone="success" icon="chart-bar" />
      <StatTile label="Errors" value="0.4%" delta="-0.1%" deltaTone="success" icon="exclamation-triangle" />
    </Grid>
  );
}
