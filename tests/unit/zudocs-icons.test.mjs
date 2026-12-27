// Iconos que registra cada parte del sitio (zudocs/scripts/icons.mjs): el paquete común, los del marco y los documentos;
// cada página, los suyos.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { componentIcons, siteIcons } from "../../zudocs/scripts/icons.mjs";

test("el paquete común lleva los iconos del marco y de los .mdx, también los que pintan los componentes que importan", (t) => {
  const docsDir = mkdtempSync(join(tmpdir(), "zudocs-icons-"));
  t.after(() => rmSync(docsDir, { recursive: true }));
  const site = { docs: { areas: [{ icon: "wifi" }] }, home: { actions: [{ icon: "trash" }] } };
  const before = siteIcons({ site, docsDir });
  for (const icon of ["wifi", "magnifying-glass", "x-mark", "sun", "moon"]) assert.ok(before.common.includes(icon), icon);
  assert.ok(!before.common.includes("star"));
  assert.ok(before.pages.index.includes("trash") && !before.common.includes("trash"), "los de la portada van con la portada");
  assert.ok(before.common.length < 100, `${before.common.length} iconos en todas las páginas`);

  writeFileSync(
    join(docsDir, "a.mdx"),
    'import {\n  Rating,\n} from "@zuccadev-labs/zuix-zui";\n\n<Icon name="trash" />\n<Rating value={4} />\n',
  );
  const after = siteIcons({ site, docsDir });
  assert.ok(after.common.includes("trash") && after.common.includes("star"));
  assert.ok(!after.pages.index.includes("trash"), "lo que ya está en el común no se repite");
});

test("cada página de componente lleva los iconos de sus ejemplos y demos, y lo compartido va una vez", () => {
  const page = (name, code) => ({ name, examples: [{ code }], htmlOnly: [] });
  const { shared, pages } = componentIcons({
    catalog: [page("Uno", '<Icon name="rocket-launch" />'), page("StatTile", ""), page("Dos", '<Icon name="sun" />')],
    demos: new Set(["StatTile"]),
    examples: new Map(),
    common: ["sun"],
  });
  assert.deepEqual(pages.get("Uno"), ["rocket-launch"]);
  assert.ok(pages.get("StatTile").length > 0, "los de su demo");
  assert.deepEqual(pages.get("Dos"), [], "lo que ya está en el común no se repite");
  assert.ok(shared.includes("eye") && !shared.includes("sun"));
});
