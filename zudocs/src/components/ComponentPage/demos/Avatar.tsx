import { Avatar, AvatarGroup } from "@zuccadev-labs/zuix-zui";

export default function AvatarDemo() {
  return (
    <>
      <Avatar name="Ana Ruiz" status="online" statusLabel="Online" />
      <AvatarGroup max={3} aria-label="Members">
        <Avatar name="Ana Ruiz" />
        <Avatar name="Leo Park" />
        <Avatar name="Mia Chen" />
        <Avatar name="Sam Diaz" />
      </AvatarGroup>
    </>
  );
}
