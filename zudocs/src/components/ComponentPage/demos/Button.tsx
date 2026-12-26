import { Button } from "@zuccadev-labs/zuix-zui";

export default function ButtonDemo() {
  return (
    <>
      <Button variant="primary" icon="plus">
        New project
      </Button>
      <Button>Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger" icon="trash">
        Delete
      </Button>
      <Button loading>Saving</Button>
      <Button size="sm">Small</Button>
      <Button disabled>Disabled</Button>
    </>
  );
}
