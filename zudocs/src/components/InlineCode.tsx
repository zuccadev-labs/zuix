import { createElement, Fragment } from "react";

// Los textos de los manifiestos son Markdown de una línea: lo que va entre comillas invertidas se pinta como código.
export function InlineCode({ text = "" }: { text?: string }) {
  // Con un grupo en el separador, las posiciones impares son lo que iba entre comillas.
  return createElement(Fragment, null, ...text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? createElement("code", null, part) : part)));
}
