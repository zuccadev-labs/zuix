import { NavLink, NavList } from "@zuccadev-labs/zuix-zui";

export default function NavListDemo() {
  return (
    <NavList label="Main" heading="Workspace">
      <NavLink href="#" icon="home" active>
        Home
      </NavLink>
      <NavLink href="#" icon="folder" trailing="12">
        Projects
      </NavLink>
      <NavLink href="#" icon="cog">
        Settings
      </NavLink>
    </NavList>
  );
}
