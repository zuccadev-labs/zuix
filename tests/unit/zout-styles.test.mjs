// Hojas por familia de zout: cada una en su subcapa, todas con el mismo orden, publicadas en zout y en el paraguas.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const families = readdirSync(new URL("../../zout/src/styles/", import.meta.url))
  .filter((f) => f !== "index.css")
  .map((f) => f.slice(0, -4));

test("zout: las hojas por familia declaran el mismo orden de capas y solo escriben en la suya", () => {
  assert.equal(families.length, 5);
  for (const family of families) {
    const layers = read(`zout/src/styles/${family}.css`).match(/^@layer [^;{]+[;{]/gm);
    assert.deepEqual(layers, ["@layer zout.site, zout.pages, zout.adaptive, zout.shell, zout.layout;", `@layer zout.${family} {`], family);
  }
});

test("zout: cada hoja por familia está en styles.css y en las entradas de zout y del paraguas", () => {
  const index = read("zout/src/styles/index.css");
  const zout = JSON.parse(read("zout/package.json"));
  const suite = JSON.parse(read("suite/package.json"));
  for (const family of families) {
    const entry = `./styles/${family}.css`;
    assert.ok(index.includes(`@import "./${family}.css";`), family);
    assert.equal(zout.exports[entry], `./src/styles/${family}.css`);
    assert.equal(zout.publishConfig.exports[entry], `./dist/styles/${family}.css`);
    assert.equal(suite.exports[entry], `./styles-${family}.css`);
  }
});
