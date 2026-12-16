// Regiones de los layouts de zout (auditoría de accesibilidad de la 0.6): MailLayout no anida un <nav> dentro de otro
// cuando las carpetas ya traen su navegación, y AuthLayout puede no ser el <main> (mainAs) dentro de un Shell.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { React, render } from "./helpers/react.mjs";

await import("../../zicon/src/all.ts");
const { MailLayout } = await import("../../zout/src/layouts/MailLayout.tsx");
const { AuthLayout } = await import("../../zout/src/layouts/AuthLayout.tsx");
const { NavList, NavLink } = await import("../../zui/src/components/navigation/NavList.tsx");

const h = React.createElement;
const navs = (html) => html.match(/<nav\b/g)?.length ?? 0;

describe("MailLayout", () => {
  test("con un NavList en las carpetas, el contenedor es un div y queda un solo nav", () => {
    const html = render(MailLayout, { folders: h(NavList, { label: "Folders" }, h(NavLink, { href: "#" }, "Inbox")), list: "L" });
    assert.match(html, /<div class="z-mail-layout__folders">/);
    assert.equal(navs(html), 1);
  });
  test("con un <nav> propio (también dentro de un fragmento), lo mismo", () => {
    const html = render(MailLayout, { folders: h(React.Fragment, null, h("nav", { "aria-label": "Mail" }, "x")), list: "L" });
    assert.match(html, /<div class="z-mail-layout__folders">/);
    assert.equal(navs(html), 1);
  });
  test("con otro contenido, el contenedor es el nav con foldersLabel", () => {
    const html = render(MailLayout, { folders: h("ul", null, h("li", null, "Inbox")), foldersLabel: "Carpetas", list: "L" });
    assert.match(html, /<nav class="z-mail-layout__folders" aria-label="Carpetas">/);
    assert.equal(navs(html), 1);
  });
});

describe("AuthLayout", () => {
  test("es un <main> por defecto y lo que diga mainAs si no", () => {
    assert.match(render(AuthLayout, { title: "Sign in", children: "f" }), /^<main class="z-auth-layout"/);
    assert.match(render(AuthLayout, { title: "Sign in", mainAs: "section", children: "f" }), /^<section class="z-auth-layout"/);
    assert.doesNotMatch(render(AuthLayout, { title: "Sign in", mainAs: "div", children: "f" }), /<main/);
  });
});
