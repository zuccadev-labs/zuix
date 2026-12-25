// Piezas que se salían de su sitio en un contenedor estrecho (auditoría visual del 2026-12-25): cada una se pinta con el
// marcado del contrato dentro de una caja con el ancho en el que fallaba.
const FITS = [
  [
    "OTPInput: ocho casillas en dos grupos",
    282,
    `<div class="z-otp" role="group">${'<input class="z-otp__cell">'.repeat(4)}<span class="z-otp__separator"></span>${'<input class="z-otp__cell">'.repeat(4)}</div>`,
    ".z-otp",
  ],
  [
    "OTPInput: seis casillas grandes",
    282,
    `<div class="z-otp" data-size="lg" role="group">${'<input class="z-otp__cell">'.repeat(6)}</div>`,
    ".z-otp",
  ],
  [
    "OTPInput matrix: seis casillas en dos grupos",
    282,
    `<div class="z-otp" data-variant="matrix" role="group">${'<span class="z-otp__slot"></span>'.repeat(3)}<span class="z-otp__separator"></span>${'<span class="z-otp__slot"></span>'.repeat(3)}</div>`,
    ".z-otp",
  ],
  [
    "BalanceCard: cifra con céntimos",
    308,
    '<article class="z-balance-card"><data class="z-balance-card__value" value="84250.8">$84,250\n<span class="z-balance-card__fraction">.80</span></data></article>',
    ".z-balance-card__value",
  ],
  ["StatTile: cifra", 103, '<div class="z-stat"><span class="z-stat__value">$48.2k</span></div>', ".z-stat__value"],
];

export default async function ({ page, test, ok }) {
  await test("ancho estrecho · OTPInput, BalanceCard y StatTile caben en su contenedor con la letra más ancha", async () => {
    const bad = await page.evaluate(async (fits) => {
      const html = document.documentElement;
      const brand = html.dataset.brand;
      html.dataset.brand = "zuccadev";
      const out = [];
      for (const [name, width, markup, selector] of fits) {
        const box = document.createElement("div");
        box.style.inlineSize = `${width}px`;
        box.innerHTML = markup;
        document.body.append(box);
        const el = box.querySelector(selector);
        el.getBoundingClientRect();
        await document.fonts.ready;
        const limit = el.parentElement.getBoundingClientRect().right;
        const last = Math.max(...[el, ...el.children].map((n) => n.getBoundingClientRect().right));
        if (last > limit + 0.5 || el.scrollWidth > el.clientWidth + 1)
          out.push(`${name}: sale ${Math.round(Math.max(last - limit, el.scrollWidth - el.clientWidth))} px`);
        box.remove();
      }
      if (brand === undefined) delete html.dataset.brand;
      else html.dataset.brand = brand;
      return out;
    }, FITS);
    ok(bad.length === 0, bad.join("; "));
  });

  await test("PaneHeader: el título no se parte mientras la línea secundaria pueda ceder", async () => {
    const lines = await page.evaluate(() => {
      const box = document.createElement("div");
      box.style.inlineSize = "306px";
      box.innerHTML =
        '<div class="z-paneheader"><span class="z-paneheader__icon" style="inline-size:14px"></span><div class="z-paneheader__titles"><span class="z-paneheader__title">Button.tsx</span><span class="z-paneheader__subtitle">zui/src/components/button/a/very/long/path</span></div><div class="z-paneheader__actions" style="inline-size:110px"></div></div>';
      document.body.append(box);
      const range = document.createRange();
      range.selectNodeContents(box.querySelector(".z-paneheader__title"));
      const n = range.getClientRects().length;
      box.remove();
      return n;
    });
    ok(lines === 1, `el título ocupa ${lines} líneas`);
  });
}
