"use client";
// Capas del cristal de `<Icon effect="glass">`. Es de cliente solo por `useId`, que da ids únicos y estables entre el
// servidor y la hidratación. `<Icon>` sigue sin hooks: le pasa los trazados ya resueltos, así que este módulo no
// depende del registro de iconos del cliente.
import { createElement, type ReactNode, useId } from "react";
import { type GlassNode, glassNodes, type IconTone } from "./glass";
import type { IconPart } from "./svg";

/** `stop-color` → `stopColor`: React nombra en camelCase los atributos SVG con guion. */
const reactName = (name: string) => name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

const toReact = (node: GlassNode, key: number): ReactNode =>
  createElement(
    node.tag,
    { key, ...Object.fromEntries(Object.entries(node.attrs).map(([k, v]) => [reactName(k), v])) },
    ...(node.children ?? []).map(toReact),
  );

export interface GlassLayersProps {
  solid: IconPart[];
  outline: IconPart[];
  variant: "outline" | "solid";
  tone: IconTone;
  compact: boolean;
  viewBox: string;
}

export function GlassLayers({ solid, outline, variant, tone, compact, viewBox }: GlassLayersProps) {
  const uid = `zg${useId()}`;
  return <>{glassNodes(solid, outline, { uid, variant, tone, compact, viewBox }).map(toReact)}</>;
}
