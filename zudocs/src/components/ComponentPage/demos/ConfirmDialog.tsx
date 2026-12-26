import { Button, ConfirmDialog, useToast } from "@zuccadev-labs/zuix-zui";

export default function ConfirmDialogDemo() {
  const { toast } = useToast();
  return (
    <ConfirmDialog
      trigger={<Button variant="danger">Delete project</Button>}
      intent="danger"
      title="Delete project?"
      description="This cannot be undone."
      confirmLabel="Delete"
      onConfirm={() => toast({ title: "Project deleted", intent: "danger" })}
    />
  );
}
