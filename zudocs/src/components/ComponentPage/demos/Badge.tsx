import { Badge } from "@zuccadev-labs/zuix-zui";

export default function BadgeDemo() {
  return (
    <>
      <Badge tone="success" dot>
        Active
      </Badge>
      <Badge tone="warning">Pending</Badge>
      <Badge tone="danger">Failed</Badge>
      <Badge tone="info">Info</Badge>
      <Badge tone="accent" variant="solid" icon="star">
        Pro
      </Badge>
    </>
  );
}
