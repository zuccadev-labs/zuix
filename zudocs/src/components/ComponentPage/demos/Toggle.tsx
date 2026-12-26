import { Toggle } from "@zuccadev-labs/zuix-zui";

export default function ToggleDemo() {
  return (
    <>
      <Toggle icon="star" label="Favourite" defaultPressed />
      <Toggle icon="bookmark" label="Bookmark" />
      <Toggle icon="bold" label="Bold" variant="ghost" defaultPressed />
      <Toggle icon="speaker-x-mark" defaultPressed>
        Mute
      </Toggle>
      <Toggle icon="eye" size="sm" label="Show hidden (small)" />
      <Toggle icon="eye" size="lg" label="Show hidden (large)" />
      <Toggle icon="lock-closed" label="Locked" disabled />
    </>
  );
}
