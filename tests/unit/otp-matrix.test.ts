// OTPInput: glifos de 5×7 con su orden de trazo, el check de puntos, el reparto del vuelo y la colocación final
// (core/otp-matrix).
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import fc from "fast-check";
import {
  CHECK_DOTS,
  CHECK_HEIGHT,
  CHECK_SETTLED,
  CHECK_WIDTH,
  glyphRows,
  isOtpStatus,
  MATRIX_CHARS,
  MATRIX_COLS,
  MATRIX_ROWS,
  matrixGlyph,
  OTP_LABELS,
  OTP_STATUSES,
  sealFlights,
  settleLayout,
  strokeOrder,
} from "../../zui/src/core/otp-matrix.ts";

describe("OTPInput · estados", () => {
  test("cuatro estados y textos en inglés por defecto", () => {
    assert.deepEqual([...OTP_STATUSES], ["idle", "verifying", "verified", "error"]);
    for (const s of OTP_STATUSES) assert.ok(isOtpStatus(s));
    assert.equal(isOtpStatus("done"), false);
    assert.equal(isOtpStatus(undefined), false);
    assert.equal(OTP_LABELS.verified, "Verified");
    assert.equal(OTP_LABELS.verifying, "Verifying code");
  });
});

describe("OTPInput · glifos de 5×7", () => {
  test("los diez dígitos y las 26 letras, cada uno en su rejilla", () => {
    assert.equal(MATRIX_CHARS, "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    for (const char of MATRIX_CHARS) {
      const rows = glyphRows(char);
      assert.equal(rows.length, MATRIX_ROWS, char);
      for (const row of rows) assert.match(row, new RegExp(`^[01]{${MATRIX_COLS}}$`), char);
      const dots = matrixGlyph(char);
      assert.equal(dots.length, rows.join("").split("1").length - 1, `${char}: un punto por cada «1»`);
      for (const d of dots) assert.equal(rows[d.y]?.[d.x], "1", `${char}: (${d.x}, ${d.y}) está encendido`);
    }
  });

  test("el «3» y el «4» del vídeo de referencia", () => {
    assert.deepEqual(glyphRows("3"), ["11111", "00010", "00100", "00010", "00001", "10001", "01110"]);
    assert.deepEqual(glyphRows("4"), ["00010", "00110", "01010", "10010", "11111", "00010", "00010"]);
  });

  test("el «3» se enciende por la tapa, baja por la diagonal y cierra por la panza", () => {
    const order = matrixGlyph("3").map((d) => `${d.x},${d.y}`);
    assert.deepEqual(order, ["0,0", "1,0", "2,0", "3,0", "4,0", "3,1", "2,2", "3,3", "4,4", "4,5", "3,6", "2,6", "1,6", "0,5"]);
  });

  test("minúsculas con el glifo de su mayúscula; oculto, un punto grueso; sin glifo, nada", () => {
    assert.deepEqual(matrixGlyph("a"), matrixGlyph("A"));
    const mask = matrixGlyph("7", true);
    assert.equal(mask.length, 9);
    assert.ok(mask.every((d) => d.x >= 1 && d.x <= 3 && d.y >= 2 && d.y <= 4));
    assert.deepEqual(matrixGlyph(undefined), []);
    assert.deepEqual(matrixGlyph(""), []);
    assert.deepEqual(matrixGlyph("?"), []);
    assert.deepEqual(glyphRows("?"), []);
  });

  test("el orden de trazo recorre todos los puntos una vez, con turnos consecutivos", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.record({ x: fc.integer({ min: 0, max: 4 }), y: fc.integer({ min: 0, max: 6 }) }), {
          selector: (p) => `${p.x},${p.y}`,
          maxLength: 35,
        }),
        (points) => {
          const order = strokeOrder(points);
          assert.equal(order.length, points.length);
          assert.deepEqual(
            order.map((d) => d.i),
            order.map((_, n) => n),
          );
          assert.deepEqual(new Set(order.map((d) => `${d.x},${d.y}`)), new Set(points.map((p) => `${p.x},${p.y}`)));
          // Empieza por el punto más alto y, a igual altura, el primero de la fila.
          if (points.length) {
            const top = Math.min(...points.map((p) => p.y));
            assert.equal(order[0]?.y, top);
            assert.equal(order[0]?.x, Math.min(...points.filter((p) => p.y === top).map((p) => p.x)));
          }
        },
      ),
    );
  });

  test("en los glifos reales el trazo es continuo: como mucho dos saltos en un dígito y tres en una letra", () => {
    for (const char of MATRIX_CHARS) {
      const dots = matrixGlyph(char);
      let jumps = 0;
      for (let n = 1; n < dots.length; n++) {
        const a = dots[n - 1];
        const b = dots[n];
        if (a && b && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) > 1) jumps += 1;
      }
      assert.ok(jumps <= (/\d/.test(char) ? 2 : 3), `${char}: ${jumps} saltos`);
    }
  });
});

describe("OTPInput · check de puntos", () => {
  test("56 puntos dentro de su caja de 20,5 × 14, de grosor tres", () => {
    assert.equal(CHECK_DOTS.length, 56);
    for (const d of CHECK_DOTS) {
      assert.ok(d.x >= 0 && d.x <= CHECK_WIDTH && d.y >= 0 && d.y <= CHECK_HEIGHT, `${d.x},${d.y}`);
    }
    assert.equal(Math.max(...CHECK_DOTS.map((d) => d.x)), CHECK_WIDTH);
    assert.equal(Math.max(...CHECK_DOTS.map((d) => d.y)), CHECK_HEIGHT);
    // El vértice es el punto más bajo; el brazo largo acaba arriba a la derecha y el corto empieza a media altura.
    const lowest = CHECK_DOTS.find((d) => d.y === CHECK_HEIGHT);
    assert.ok(lowest && lowest.x > 6 && lowest.x < 8);
    assert.ok(CHECK_DOTS.some((d) => d.y === 0 && d.x > 19));
    assert.equal(Math.min(...CHECK_DOTS.filter((d) => d.x < 1).map((d) => d.y)), 7);
  });

  test("en orden de trazo: del brazo corto al largo, sin repetir puntos", () => {
    for (let n = 1; n < CHECK_DOTS.length; n++) {
      const a = CHECK_DOTS[n - 1];
      const b = CHECK_DOTS[n];
      assert.ok(a && b && (a.x < b.x || (a.x === b.x && a.y < b.y)));
    }
    assert.equal(new Set(CHECK_DOTS.map((d) => `${d.x},${d.y}`)).size, CHECK_DOTS.length);
  });
});

describe("OTPInput · vuelo y colocación", () => {
  const point = fc.record({ x: fc.double({ min: -500, max: 500, noNaN: true }), y: fc.double({ min: -100, max: 100, noNaN: true }) });

  test("vuelan tantos puntos como el mayor de los dos conjuntos; todos los orígenes y destinos se usan", () => {
    fc.assert(
      fc.property(fc.array(point, { minLength: 1, maxLength: 120 }), fc.integer({ min: 1, max: 80 }), (sources, targets) => {
        const flights = sealFlights(sources, targets);
        assert.equal(flights.length, Math.max(sources.length, targets));
        assert.equal(new Set(flights.map((f) => f.source)).size, sources.length);
        assert.equal(new Set(flights.map((f) => f.target)).size, targets);
        for (const f of flights) {
          assert.ok(f.source >= 0 && f.source < sources.length);
          assert.ok(f.target >= 0 && f.target < targets);
          assert.ok(f.order >= 0 && f.order <= 1);
        }
        // El turno crece y los destinos avanzan por el trazo del check.
        for (let n = 1; n < flights.length; n++) {
          assert.ok((flights[n]?.order ?? 0) > (flights[n - 1]?.order ?? 0));
          assert.ok((flights[n]?.target ?? 0) >= (flights[n - 1]?.target ?? 0));
        }
      }),
    );
  });

  test("los puntos salen de izquierda a derecha: el primer dígito alimenta el brazo corto", () => {
    const sources = [
      { x: 300, y: 10 },
      { x: 10, y: 20 },
      { x: 150, y: 5 },
      { x: 10, y: 0 },
    ];
    const flights = sealFlights(sources);
    assert.equal(flights.length, CHECK_DOTS.length);
    const xs = flights.map((f) => sources[f.source]?.x ?? 0);
    for (let n = 1; n < xs.length; n++) assert.ok((xs[n] ?? 0) >= (xs[n - 1] ?? 0));
    // A igual x, primero el de arriba.
    assert.equal(flights[0]?.source, 3);
    assert.equal(flights.at(-1)?.source, 0);
    assert.equal(flights[0]?.target, 0);
    assert.equal(flights.at(-1)?.target, CHECK_DOTS.length - 1);
  });

  test("sin puntos de origen no hay vuelo; un solo vuelo tiene turno 0", () => {
    assert.deepEqual(sealFlights([]), []);
    assert.deepEqual(sealFlights([{ x: 0, y: 0 }], 0), []);
    assert.deepEqual(sealFlights([{ x: 0, y: 0 }], 1), [{ source: 0, target: 0, order: 0 }]);
  });

  test("check y palabra quedan centrados; el check encoge desde su borde izquierdo", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 10, max: 600, noNaN: true }),
        fc.double({ min: 0, max: 400, noNaN: true }),
        fc.double({ min: 0, max: 40, noNaN: true }),
        (check, label, gap) => {
          const { shift, labelStart } = settleLayout(check, label, gap);
          const left = -check / 2 + shift;
          const right = labelStart + label;
          assert.ok(Math.abs(left + right) < 1e-6, "simétrico respecto al centro");
          assert.ok(Math.abs(labelStart - (left + check * CHECK_SETTLED + gap)) < 1e-6, "la palabra va tras el check y el hueco");
        },
      ),
    );
    // Las medidas del vídeo (px del fotograma): check de 374, palabra de 200 y hueco de 26: apenas se mueve.
    assert.ok(Math.abs(settleLayout(374, 200, 26).shift) < 5);
  });
});
