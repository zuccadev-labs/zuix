// OTPInput (core/otp): limpieza por modo, separadores, qué casillas entran y con qué retraso, y el halo y la entrada
// de la variante de cristal en happy-dom (sin layout: las medidas se fijan a mano).
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import fc from "fast-check";
import { OTP_STAGGER_MS, otpBreaks, otpClean, otpEntries, placeOtpGlow, popOtpCell, popOtpEntries } from "../../zui/src/core/otp.ts";

describe("otpClean", () => {
  test("numeric deja solo dígitos; text, letras y dígitos", () => {
    assert.equal(otpClean(" 48-15 16 ", "numeric"), "481516");
    assert.equal(otpClean("ab-12 CD", "text"), "ab12CD");
    assert.equal(otpClean("", "numeric"), "");
  });
  test("el resultado solo tiene caracteres admitidos y es idempotente", () => {
    fc.assert(
      fc.property(fc.string(), (raw) => {
        const digits = otpClean(raw, "numeric");
        const alnum = otpClean(raw, "text");
        assert.match(digits, /^\d*$/);
        assert.match(alnum, /^[a-zA-Z0-9]*$/);
        assert.equal(otpClean(digits, "numeric"), digits);
        assert.equal(otpClean(alnum, "text"), alnum);
      }),
    );
  });
});

describe("otpBreaks", () => {
  test("un separador al final de cada grupo salvo el último", () => {
    assert.deepEqual([...otpBreaks(6, [3, 3])], [3]);
    assert.deepEqual([...otpBreaks(8, [4, 4])], [4]);
    assert.deepEqual([...otpBreaks(9, [3, 3, 3])], [3, 6]);
  });
  test("sin grupos, o con cortes fuera del código, no hay separadores", () => {
    assert.equal(otpBreaks(6).size, 0);
    assert.equal(otpBreaks(6, []).size, 0);
    assert.deepEqual([...otpBreaks(4, [0, 6, 2])], []);
  });
});

describe("otpEntries", () => {
  test("escribir un carácter: entra esa casilla, sin espera", () => {
    assert.deepEqual(otpEntries("12", "123"), [{ index: 2, delay: 0 }]);
    assert.deepEqual(otpEntries("123", "193"), [{ index: 1, delay: 0 }]);
  });
  test("pegar: las casillas nuevas entran en cascada", () => {
    assert.deepEqual(
      otpEntries("", "4815"),
      [0, 1, 2, 3].map((index) => ({ index, delay: index * OTP_STAGGER_MS })),
    );
    // Las que no cambian no cuentan en la cascada.
    assert.deepEqual(otpEntries("4800", "4815"), [
      { index: 2, delay: 0 },
      { index: 3, delay: OTP_STAGGER_MS },
    ]);
  });
  test("borrar no anima nada", () => {
    assert.deepEqual(otpEntries("1234", "134"), []);
    assert.deepEqual(otpEntries("1234", ""), []);
    assert.deepEqual(otpEntries("12", "12"), []);
  });
});

function glassGroup(count: number) {
  const group = document.createElement("div");
  group.className = "z-otp";
  group.dataset.variant = "glass";
  const cells = Array.from({ length: count }, (_, i) => {
    const cell = document.createElement("input");
    cell.className = "z-otp__cell";
    Object.defineProperties(cell, {
      offsetLeft: { value: i * 52 },
      offsetTop: { value: 0 },
      offsetWidth: { value: 44 },
      offsetHeight: { value: 48 },
    });
    group.append(cell);
    return cell;
  });
  const glow = document.createElement("span");
  glow.className = "z-otp__glow";
  group.append(glow);
  document.body.replaceChildren(group);
  return { group, cells, glow };
}

describe("halo de cristal", () => {
  test("se coloca sobre la casilla indicada y la primera vez no viaja", async () => {
    const { group, cells, glow } = glassGroup(6);
    placeOtpGlow(group, cells[2]);
    assert.equal(glow.style.getPropertyValue("--z-otp-glow-x"), "104px");
    assert.equal(glow.style.getPropertyValue("--z-otp-glow-w"), "44px");
    assert.equal(glow.style.getPropertyValue("--z-otp-glow-h"), "48px");
    assert.ok(glow.hasAttribute("data-placed") && glow.hasAttribute("data-instant"));
    // Dos cuadros de animación; con la máquina cargada pueden tardar más de 16 ms cada uno.
    for (let i = 0; i < 50 && glow.hasAttribute("data-instant"); i++) await new Promise((resolve) => setTimeout(resolve, 20));
    assert.ok(!glow.hasAttribute("data-instant"), "tras dos cuadros, se desliza");
  });
  test("sin casilla, sigue al foco; fuera del grupo o sin halo no hace nada", () => {
    const { group, cells, glow } = glassGroup(4);
    cells[3]?.focus();
    placeOtpGlow(group);
    assert.equal(glow.style.getPropertyValue("--z-otp-glow-x"), "156px");
    cells[3]?.blur();
    glow.style.removeProperty("--z-otp-glow-x");
    placeOtpGlow(group);
    assert.equal(glow.style.getPropertyValue("--z-otp-glow-x"), "");
    glow.remove();
    assert.doesNotThrow(() => placeOtpGlow(group, cells[0]));
  });
});

describe("entrada de cada carácter", () => {
  test("popOtpCell vuelve a poner data-pop con su retraso", () => {
    const { cells } = glassGroup(2);
    const cell = cells[0] as HTMLInputElement;
    popOtpCell(cell);
    assert.ok(cell.hasAttribute("data-pop"));
    assert.equal(cell.style.getPropertyValue("--z-otp-delay"), "0ms");
    popOtpCell(cell, 90);
    assert.equal(cell.style.getPropertyValue("--z-otp-delay"), "90ms");
  });
  test("popOtpEntries anima solo las casillas nuevas, en cascada", () => {
    const { cells } = glassGroup(4);
    popOtpEntries([...cells, null], "1", "1234");
    assert.deepEqual(
      cells.map((c) => c.hasAttribute("data-pop")),
      [false, true, true, true],
    );
    assert.equal(cells[3]?.style.getPropertyValue("--z-otp-delay"), `${2 * OTP_STAGGER_MS}ms`);
    assert.doesNotThrow(() => popOtpEntries([], "", "12"));
  });
});
