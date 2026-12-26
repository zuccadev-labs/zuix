import { DataTable } from "@zuccadev-labs/zuix-zui";

const users = [
  { id: 1, name: "Ana Ruiz", role: "Owner", seats: 3 },
  { id: 2, name: "Leo Park", role: "Editor", seats: 1 },
  { id: 3, name: "Mia Chen", role: "Viewer", seats: 2 },
];

export default function DataTableDemo() {
  return (
    <DataTable
      caption="Users"
      captionHidden
      rows={users}
      rowKey={(u) => u.id}
      defaultSort={{ key: "name", direction: "asc" }}
      columns={[
        { key: "name", header: "Name", accessor: (u) => u.name, sortable: true },
        { key: "role", header: "Role", accessor: (u) => u.role },
        { key: "seats", header: "Seats", accessor: (u) => u.seats, sortable: true, align: "end", mono: true },
      ]}
    />
  );
}
