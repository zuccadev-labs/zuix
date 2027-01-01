import assert from "node:assert/strict";
import { test } from "node:test";
import { arcPositions } from "../../zui/src/core/arc-menu.ts";

test("arco: simétrico, sobre el círculo de radio 1, y nadie baja del borde", () => {
  assert.deepEqual(arcPositions(0), []);
  assert.deepEqual(arcPositions(1), [{ x: 0, y: 1 }]);
  for (const n of [3, 5, 7]) {
    const spots = arcPositions(n);
    assert.deepEqual(spots[(n - 1) / 2], { x: 0, y: 1 });
    spots.forEach(({ x, y }, i) => {
      assert.ok(Math.abs(Math.hypot(x, y) - 1) < 0.002);
      assert.equal(x + spots[n - 1 - i]!.x, 0);
      assert.ok(y >= 0.57, `${n}: ${y}`);
      if (i) assert.ok(x > spots[i - 1]!.x);
    });
  }
});
