// Fecha del navegador en las suites de pruebas (tests/html, tests/browser y el rastreo de tests/site).
//   Un caso que depende del día (un Calendar sin `data-today`, «Hoy», preajustes relativos) puede pasar un día y
//   fallar al siguiente: la CI corre en UTC y a veces cruza la medianoche. `ZUIX_NOW` reproduce en local otro
//   día: `TZ=UTC ZUIX_NOW=2026-12-01T01:00:00Z node tests/html/run.mjs Calendar`.
//   No se usa `page.clock`: congela `Date.now` y la búsqueda por letra, los temporizadores y los relojes dependen
//   de que el tiempo avance. Aquí `Date` solo se desplaza: empieza en `ZUIX_NOW` y sigue corriendo.

const now = process.env.ZUIX_NOW ? Date.parse(process.env.ZUIX_NOW) : null;
if (now !== null && Number.isNaN(now)) throw new Error(`ZUIX_NOW no es una fecha: ${process.env.ZUIX_NOW}`);

/** Desplaza `Date` de la página a `ZUIX_NOW`, si está definida. Va antes de la primera navegación. */
export async function shiftClock(page) {
  if (now === null) return;
  await page.addInitScript((offset) => {
    const RealDate = Date;
    class ShiftedDate extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [RealDate.now() + offset]));
      }
      static now() {
        return RealDate.now() + offset;
      }
    }
    globalThis.Date = ShiftedDate;
  }, now - Date.now());
}

/**
 * Adelanta `Date` en todas las páginas de un contexto. El rastreo del sitio lo usa para que el navegador nunca esté
 * en el día en que se compiló: una página que pinta «hoy» en el servidor sin fijarlo (un `today` que falta) da un
 * error de hidratación de React. Sin esto, solo se veía cuando la CI cruzaba la medianoche entre el build y el rastreo.
 */
export async function shiftContextDays(context, days) {
  await context.addInitScript((offset) => {
    const RealDate = Date;
    class ShiftedDate extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [RealDate.now() + offset]));
      }
      static now() {
        return RealDate.now() + offset;
      }
    }
    globalThis.Date = ShiftedDate;
  }, days * 86_400_000);
}
