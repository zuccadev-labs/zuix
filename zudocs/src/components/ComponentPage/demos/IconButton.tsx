import { IconButton } from "@zuccadev-labs/zuix-zui";

export default function IconButtonDemo() {
  return (
    <>
      <IconButton icon="plus" label="New project" variant="primary" />
      <IconButton icon="gear" label="Settings" />
      <IconButton icon="bell" label="Notifications" variant="outline" />
      <IconButton icon="x-mark" label="Close" variant="ghost" />
      <IconButton icon="star" iconVariant="solid" label="Remove from favourites" active />
      <IconButton icon="trash" label="Delete" variant="danger" />
      <IconButton icon="arrow-path" label="Refreshing" loading />
      <IconButton icon="pencil" label="Edit (small)" size="sm" />
      <IconButton icon="pencil" label="Edit (large)" size="lg" />
    </>
  );
}
