import { Card, ContextMenu } from "@zuccadev-labs/zuix-zui";

export default function ContextMenuDemo() {
  return (
    <ContextMenu
      label="File actions"
      items={[
        { id: "open", label: "Open", onSelect: () => {} },
        { id: "move", label: "Move to", items: [{ id: "archive", label: "Archive", onSelect: () => {} }] },
        { type: "separator" },
        { id: "delete", label: "Delete", danger: true, shortcut: "Del", onSelect: () => {} },
      ]}
    >
      <Card>Right-click this area</Card>
    </ContextMenu>
  );
}
