import { Badge, Button, Card, CardFooter, CardHeader } from "@zuccadev-labs/zuix-zui";

export default function CardDemo() {
  return (
    <Card>
      <CardHeader title="Billing" subtitle="Next invoice on 1 December" action={<Badge tone="success">Active</Badge>} />
      <p>Team plan, 8 seats.</p>
      <CardFooter>
        <Button variant="ghost">Cancel plan</Button>
        <Button variant="primary">Manage</Button>
      </CardFooter>
    </Card>
  );
}
