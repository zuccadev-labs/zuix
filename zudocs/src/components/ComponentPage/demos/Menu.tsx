import { Button, Menu } from "@zuccadev-labs/zuix-zui";

export default function MenuDemo() {
  return (
    <Menu
      label="Project actions"
      trigger={<Button iconRight="chevron-down">Actions</Button>}
      items={[
        { type: "label", label: "Project" },
        { id: "rename", label: "Rename", icon: "pencil", shortcut: "F2", onSelect: () => {} },
        { id: "duplicate", label: "Duplicate", icon: "copy", onSelect: () => {} },
        { type: "separator" },
        { id: "delete", label: "Delete", icon: "trash", danger: true, onSelect: () => {} },
      ]}
    />
  );
}
