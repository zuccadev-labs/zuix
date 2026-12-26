import { Tree } from "@zuccadev-labs/zuix-zui";

export default function TreeDemo() {
  return (
    <Tree
      label="Project files"
      defaultExpanded={["src"]}
      nodes={[
        {
          id: "src",
          label: "src",
          icon: "folder",
          children: [
            { id: "src/index.ts", label: "index.ts", icon: "document" },
            { id: "src/app.tsx", label: "app.tsx", icon: "document" },
          ],
        },
        { id: "readme", label: "README.md", icon: "document" },
      ]}
    />
  );
}
