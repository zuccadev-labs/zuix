import { Button, EmptyState } from "@zuccadev-labs/zuix-zui";

export default function EmptyStateDemo() {
  return (
    <EmptyState
      icon="folder-plus"
      title="No projects yet"
      description="Create your first project to start organising work."
      action={
        <Button variant="primary" icon="plus">
          New project
        </Button>
      }
    />
  );
}
